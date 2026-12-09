import { describe, expect, it } from 'vitest'
import { defaultValues } from '#toolkit/fields.js'
import { buildDocument, DOCUMENT_KINDS, documentFields, emptyLine } from './document.js'

const now = new Date('2026-01-01T00:00:00Z')
const line = (description, quantity, price) => ({ description, quantity, price })
const build = (kind, values) =>
  buildDocument(
    kind,
    { ...defaultValues(documentFields(kind)), from: 'Us', to: 'Them', ...values },
    now,
  )

describe('documentFields', () => {
  it('asks the same of every kind, in its own words', () => {
    const labels = (kind) => documentFields(kind).map((field) => field.label)
    expect(labels('invoice')).toEqual([
      'From: name and address',
      'Bill to: name and address',
      'Invoice number',
      'Currency',
      'Invoice date',
      'Due date',
      'Lines',
      'Discount in %',
      'Tax in %',
      'Name of the tax',
      'Notes',
    ])
    expect(labels('quotation')).toContain('Valid until')
    expect(labels('purchase-order')).toContain('Ship to, if it is another address')
    expect(Object.keys(DOCUMENT_KINDS)).toEqual(['invoice', 'quotation', 'purchase-order'])
  })

  it('starts with one empty line, and asks for the name of a tax only when there is one', () => {
    const fields = documentFields('invoice')
    expect(fields.find((field) => field.id === 'items').default).toEqual([emptyLine()])
    const taxName = fields.find((field) => field.id === 'taxName')
    expect(taxName.show({ tax: 0 })).toBe(false)
    expect(taxName.show({})).toBe(false)
    expect(taxName.show({ tax: 7.5 })).toBe(true)
    expect(fields.find((field) => field.id === 'currency').data[0]).toEqual({
      value: 'USD',
      label: 'USD, US dollar',
    })
  })
})

describe('buildDocument', () => {
  it('makes a plain document from the least it needs', () => {
    expect(build('invoice', {})).toEqual({
      title: 'Invoice',
      name: 'Invoice',
      facts: [{ label: 'Invoice date', value: 'January 1, 2026' }],
      parties: [
        { label: 'From', text: 'Us' },
        { label: 'Bill to', text: 'Them' },
      ],
      lines: [],
      sums: [{ label: 'Amount due', value: '$0.00', main: true }],
      notes: '',
    })
  })

  it('works out the lines and the sums', () => {
    const invoice = build('invoice', {
      number: ' INV-7 ',
      date: '2026-03-31',
      secondDate: '2026-04-30',
      items: [line('Design', '3', '19.99'), line(' Hosting ', '1.5', '0.333'), emptyLine()],
      discount: 10,
      tax: 25,
      taxName: ' VAT ',
      notes: ' Pay within 30 days. ',
    })
    expect(invoice.name).toBe('Invoice INV-7')
    expect(invoice.facts).toEqual([
      { label: 'Invoice number', value: 'INV-7' },
      { label: 'Invoice date', value: 'March 31, 2026' },
      { label: 'Due date', value: 'April 30, 2026' },
    ])
    expect(invoice.lines).toEqual([
      { description: 'Design', quantity: '3', price: '$19.99', amount: '$59.97' },
      { description: 'Hosting', quantity: '1.5', price: '$0.333', amount: '$0.50' },
    ])
    expect(invoice.sums).toEqual([
      { label: 'Subtotal', value: '$60.47' },
      { label: 'Discount (10%)', value: '-$6.05' },
      { label: 'VAT (25%)', value: '$13.61' },
      { label: 'Amount due', value: '$68.03', main: true },
    ])
    expect(invoice.notes).toBe('Pay within 30 days.')
  })

  it('reads lines as people fill them in', () => {
    const { lines, sums } = build('quotation', {
      currency: 'JPY',
      items: [
        line('Only a description', '', ''),
        line('', '2', '1,500'),
        line('', '5', ' '),
        line('Credit', '1', '-500'),
      ],
      tax: 10,
      taxName: '',
    })
    expect(lines).toEqual([
      { description: 'Only a description', quantity: '1', price: '¥0', amount: '¥0' },
      { description: '', quantity: '2', price: '¥1,500', amount: '¥3,000' },
      { description: 'Credit', quantity: '1', price: '-¥500', amount: '-¥500' },
    ])
    expect(sums).toEqual([
      { label: 'Subtotal', value: '¥2,500' },
      { label: 'Tax (10%)', value: '¥250' },
      { label: 'Total', value: '¥2,750', main: true },
    ])
  })

  it('shows the discount as taken off, and a discount of everything as zero', () => {
    const { sums } = build('quotation', { items: [line('Work', '1', '80')], discount: 100 })
    expect(sums).toEqual([
      { label: 'Subtotal', value: '$80.00' },
      { label: 'Discount (100%)', value: '-$80.00' },
      { label: 'Total', value: '$0.00', main: true },
    ])
    expect(build('quotation', { discount: 5 }).sums[1]).toEqual({
      label: 'Discount (5%)',
      value: '$0.00',
    })
  })

  it('names the parties of a purchase order, with a delivery address when there is one', () => {
    const order = build('purchase-order', { number: 'PO-1', shipTo: ' Warehouse 4\nDock B ' })
    expect(order.title).toBe('Purchase order')
    expect(order.parties).toEqual([
      { label: 'Buyer', text: 'Us' },
      { label: 'Supplier', text: 'Them' },
      { label: 'Ship to', text: 'Warehouse 4\nDock B' },
    ])
    expect(order.facts[0]).toEqual({ label: 'Order number', value: 'PO-1' })
    expect(build('purchase-order', {}).parties).toHaveLength(2)
  })

  it('uses today in the time zone of the reader', () => {
    const evening = new Date(2026, 4, 9, 23, 30)
    const values = { ...defaultValues(documentFields('invoice')), from: 'Us', to: 'Them' }
    expect(buildDocument('invoice', values, evening).facts[0].value).toBe('May 9, 2026')
  })

  it('explains what it cannot read', () => {
    expect(() => build('invoice', { items: [line('A', '1', '1'), line('B', 'two', '1')] })).toThrow(
      'Line 2: the quantity is not a number.',
    )
    expect(() => build('invoice', { items: [line('A', '1', '12 dollars')] })).toThrow(
      'Line 1: the price is not a number.',
    )
    expect(() => build('invoice', { items: [line('A', '-1', '5')] })).toThrow(
      'Line 1: the quantity cannot be negative.',
    )
    expect(() => build('invoice', { date: '2026-02-31' })).toThrow(
      'The invoice date is not a date. Pick one, or write it as 2026-03-31.',
    )
    expect(() => build('invoice', { date: 'tomorrow' })).toThrow('The invoice date is not a date.')
    expect(() => build('quotation', { secondDate: '2026-13-01' })).toThrow(
      'The “valid until” date is not a date.',
    )
  })
})
