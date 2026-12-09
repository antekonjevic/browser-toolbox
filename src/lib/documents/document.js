// Invoices, quotations and purchase orders: one form and one layout, with the
// words that differ between them.
import { parseNumber } from '#toolkit/fields.js'
import { ToolError } from '#toolkit/tool-error.js'
import { currencyDigits, documentTotals, formatMoney } from './totals.js'

export const DOCUMENT_KINDS = {
  invoice: {
    title: 'Invoice',
    from: 'From',
    to: 'Bill to',
    number: 'Invoice number',
    numberExample: 'INV-0001',
    date: 'Invoice date',
    secondDate: 'Due date',
    total: 'Amount due',
    notesExample: 'Payment terms and bank details',
  },
  quotation: {
    title: 'Quotation',
    from: 'From',
    to: 'Prepared for',
    number: 'Quotation number',
    numberExample: 'Q-0001',
    date: 'Date',
    secondDate: 'Valid until',
    total: 'Total',
    notesExample: 'What the price includes, and the terms',
  },
  'purchase-order': {
    title: 'Purchase order',
    from: 'Buyer',
    to: 'Supplier',
    shipTo: 'Ship to',
    number: 'Order number',
    numberExample: 'PO-0001',
    date: 'Order date',
    secondDate: 'Deliver by',
    total: 'Total',
    notesExample: 'Delivery instructions and payment terms',
  },
}

const CURRENCIES = [
  ['USD', 'US dollar'],
  ['EUR', 'Euro'],
  ['GBP', 'Pound sterling'],
  ['CAD', 'Canadian dollar'],
  ['AUD', 'Australian dollar'],
  ['NZD', 'New Zealand dollar'],
  ['CHF', 'Swiss franc'],
  ['SEK', 'Swedish krona'],
  ['NOK', 'Norwegian krone'],
  ['DKK', 'Danish krone'],
  ['PLN', 'Polish zloty'],
  ['CZK', 'Czech koruna'],
  ['JPY', 'Japanese yen'],
  ['INR', 'Indian rupee'],
  ['SGD', 'Singapore dollar'],
  ['HKD', 'Hong Kong dollar'],
  ['AED', 'UAE dirham'],
  ['ZAR', 'South African rand'],
  ['BRL', 'Brazilian real'],
  ['MXN', 'Mexican peso'],
].map(([value, name]) => ({ value, label: `${value}, ${name}` }))

/** A new, empty line of a document, as the form holds it. */
export const emptyLine = () => ({ description: '', quantity: '1', price: '' })

/** The form for one kind of document. */
export function documentFields(kind) {
  const words = DOCUMENT_KINDS[kind]
  const party = (id, label) => ({
    id,
    type: 'textarea',
    label,
    default: '',
    placeholder: 'Name\nStreet and number\nPostcode and city',
    wide: false,
  })
  return [
    { ...party('from', `${words.from}: name and address`), required: true },
    { ...party('to', `${words.to}: name and address`), required: true },
    ...(words.shipTo
      ? [{ ...party('shipTo', `${words.shipTo}, if it is another address`), wide: true }]
      : []),
    {
      id: 'number',
      type: 'text',
      label: words.number,
      default: '',
      placeholder: words.numberExample,
    },
    { id: 'currency', type: 'select', label: 'Currency', data: CURRENCIES, default: 'USD' },
    {
      id: 'date',
      type: 'date',
      label: words.date,
      description: 'Left empty, it is today.',
      default: '',
    },
    {
      id: 'secondDate',
      type: 'date',
      label: words.secondDate,
      description: 'Left empty, it is left out.',
      default: '',
    },
    { id: 'items', type: 'items', label: 'Lines', default: [emptyLine()] },
    { id: 'discount', type: 'number', label: 'Discount in %', min: 0, max: 100, default: 0 },
    { id: 'tax', type: 'number', label: 'Tax in %', min: 0, max: 100, default: 0 },
    {
      id: 'taxName',
      type: 'text',
      label: 'Name of the tax',
      default: 'Tax',
      placeholder: 'VAT',
      show: (values) => values.tax > 0,
    },
    { id: 'notes', type: 'textarea', label: 'Notes', default: '', placeholder: words.notesExample },
  ]
}

const longDate = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' })

/** A date from the form (2026-03-31) written out, such as March 31, 2026. */
function writeDate(text, name) {
  const date = new Date(`${text}T00:00:00Z`)
  // A day that does not exist, such as 31 February, would come back as another day.
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== text) {
    throw new ToolError(`${name} is not a date. Pick one, or write it as 2026-03-31.`)
  }
  return longDate.format(date)
}

/** The lines that have something on them, with their numbers read. */
function readLines(rows) {
  const items = []
  rows.forEach((row, index) => {
    const description = row.description.trim()
    if (description === '' && row.price.trim() === '') return
    const number = (text, what, whenEmpty) => {
      const { value, error } = parseNumber(text)
      if (error) throw new ToolError(`Line ${index + 1}: the ${what} is not a number.`)
      return value ?? whenEmpty
    }
    const quantity = number(row.quantity, 'quantity', 1)
    if (quantity < 0) throw new ToolError(`Line ${index + 1}: the quantity cannot be negative.`)
    items.push({ description, quantity, price: number(row.price, 'price', 0) })
  })
  return items
}

/**
 * The document as the page prints it: every text final, every amount worked
 * out and written with its currency. `now` gives today's date for a document
 * that does not say its own.
 */
export function buildDocument(kind, values, now) {
  const words = DOCUMENT_KINDS[kind]
  const { currency, discount, tax } = values
  const money = (amount, options) => formatMoney(amount, currency, options)
  const totals = documentTotals({
    items: readLines(values.items),
    discountPercent: discount,
    taxPercent: tax,
    digits: currencyDigits(currency),
  })

  const today = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()))
  const date = values.date
    ? writeDate(values.date, `The ${words.date.toLowerCase()}`)
    : longDate.format(today)
  const secondDate =
    values.secondDate &&
    writeDate(values.secondDate, `The “${words.secondDate.toLowerCase()}” date`)

  const sums = []
  if (discount > 0 || tax > 0) sums.push({ label: 'Subtotal', value: money(totals.subtotal) })
  if (discount > 0) sums.push({ label: `Discount (${discount}%)`, value: money(-totals.discount) })
  if (tax > 0)
    sums.push({ label: `${values.taxName.trim() || 'Tax'} (${tax}%)`, value: money(totals.tax) })
  sums.push({ label: words.total, value: money(totals.total), main: true })

  const number = values.number.trim()
  return {
    title: words.title,
    name: number ? `${words.title} ${number}` : words.title,
    facts: [
      { label: words.number, value: number },
      { label: words.date, value: date },
      { label: words.secondDate, value: secondDate },
    ].filter((fact) => fact.value),
    parties: [
      { label: words.from, text: values.from.trim() },
      { label: words.to, text: values.to.trim() },
      { label: words.shipTo, text: (values.shipTo ?? '').trim() },
    ].filter((party) => party.text),
    lines: totals.lines.map((line) => ({
      description: line.description,
      quantity: String(line.quantity),
      price: money(line.price, { precise: true }),
      amount: money(line.amount),
    })),
    sums,
    notes: values.notes.trim(),
  }
}
