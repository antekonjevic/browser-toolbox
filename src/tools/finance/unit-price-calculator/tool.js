// Which of several packs is the cheapest for what is in it.
import { parseNumber } from '#toolkit/fields.js'
import { ToolError } from '#toolkit/tool-error.js'

export const emptyRow = () => ({ name: '', price: '', amount: '' })
const row = (name, price, amount) => ({ name, price, amount })

export const fields = [
  {
    id: 'rows',
    type: 'items',
    label: 'Items to compare',
    description:
      'The price of each pack and how much is in it, all in the same unit: grams, litres, sheets. Empty rows are left out.',
    columns: [
      { key: 'name', label: 'Name (optional)', name: true },
      { key: 'price', label: 'Price' },
      { key: 'amount', label: 'Amount' },
    ],
    empty: emptyRow,
    default: [row('Small pack', '2.40', '250'), row('Large pack', '4.10', '500')],
  },
  {
    id: 'per',
    type: 'select',
    label: 'Show the price of',
    data: [
      { value: '1', label: '1 unit' },
      { value: '10', label: '10 units' },
      { value: '100', label: '100 units' },
      { value: '1000', label: '1,000 units' },
    ],
    default: '100',
  },
]

export const outputs = [
  { id: 'best', label: 'Cheapest' },
  { id: 'price', label: 'Its unit price', significant: 4 },
  { id: 'saves', label: 'Less than the dearest by', decimals: 1, suffix: '%' },
  { id: 'count', label: 'Items compared', decimals: 0 },
]

export const outputLabel = 'From the cheapest to the dearest'

const write = (value) => String(Number(value.toPrecision(4)))
// Two prices that differ only in the last digits a division leaves are the same price.
const same = (one, other) => Math.abs(one - other) <= 1e-12 * Math.max(one, other)

/** The number in a cell, or null when it is empty. */
function readCell(text, place, name) {
  const { value, error } = parseNumber(String(text), { min: 0 })
  if (error) throw new ToolError(`Row ${place}, ${name}: ${error}`)
  return value
}

export function build({ rows, per }) {
  const size = Number(per)
  const items = []
  rows.forEach((one, index) => {
    const place = index + 1
    const price = readCell(one.price, place, 'price')
    const amount = readCell(one.amount, place, 'amount')
    const name = String(one.name).trim()
    if (price === null && amount === null && name === '') return
    if (price === null) throw new ToolError(`Row ${place} has no price.`)
    if (amount === null) throw new ToolError(`Row ${place} has no amount.`)
    if (amount === 0) throw new ToolError(`Row ${place}: the amount must be above 0.`)
    const unit = (price / amount) * size
    if (!Number.isFinite(unit)) throw new ToolError(`Row ${place}: those numbers are too large.`)
    items.push({ name: name || `Item ${place}`, unit })
  })
  if (items.length === 0)
    throw new ToolError('Fill in the price and the amount of at least one item.')
  // Rows that cost the same keep the order they were typed in.
  const ranked = [...items].sort((a, b) => a.unit - b.unit)
  const [best] = ranked
  const dearest = ranked.at(-1)
  const what = size === 1 ? 'a unit' : `${per === '1000' ? '1,000' : per} units`
  const lines = ranked.map((item, index) => {
    const more = same(item.unit, best.unit)
      ? index === 0
        ? 'the cheapest'
        : 'the same price'
      : best.unit === 0
        ? 'more than nothing'
        : `${write((item.unit / best.unit - 1) * 100)}% more`
    return `${index + 1}. ${item.name}: ${write(item.unit)} for ${what}, ${more}`
  })
  return {
    best: best.name,
    price: best.unit,
    saves: dearest.unit === 0 ? 0 : (1 - best.unit / dearest.unit) * 100,
    count: items.length,
    text: lines.join('\n'),
  }
}

export const examples = [
  {
    values: {
      rows: [row('Small pack', '2.40', '250'), row('Large pack', '4.10', '500')],
      per: '100',
    },
    note: 'A small pack of 250 for 2.40 and a large pack of 500 for 4.10',
    output: {
      best: 'Large pack',
      price: 0.8199999999999998,
      saves: 14.583333333333348,
      count: 2,
      text: '1. Large pack: 0.82 for 100 units, the cheapest\n2. Small pack: 0.96 for 100 units, 17.07% more',
    },
  },
  {
    values: {
      rows: [row('', '3.29', '6'), row('', '5.99', '12'), row('', '10.49', '24')],
      per: '1',
    },
    output: {
      best: 'Item 3',
      price: 0.4370833333333333,
      saves: 20.2887537993921,
      count: 3,
      text: '1. Item 3: 0.4371 for a unit, the cheapest\n2. Item 2: 0.4992 for a unit, 14.2% more\n3. Item 1: 0.5483 for a unit, 25.45% more',
    },
  },
  {
    values: {
      rows: [
        row('Bottle', '1.89', '1.5'),
        emptyRow(),
        row('Can', '0.79', '0.33'),
        row('Crate', '11.34', '9'),
      ],
      per: '1',
    },
    output: {
      best: 'Bottle',
      price: 1.26,
      saves: 47.367088607594944,
      count: 3,
      text: '1. Bottle: 1.26 for a unit, the cheapest\n2. Crate: 1.26 for a unit, the same price\n3. Can: 2.394 for a unit, 90% more',
    },
  },
  {
    values: { rows: [row('Roll', '1,250', '4,000'), row('Offcut', '0', '50')], per: '1000' },
    output: {
      best: 'Offcut',
      price: 0,
      saves: 100,
      count: 2,
      text: '1. Offcut: 0 for 1,000 units, the cheapest\n2. Roll: 312.5 for 1,000 units, more than nothing',
    },
  },
  {
    values: { rows: [row('Only one', '7.5', '300')], per: '10' },
    output: {
      best: 'Only one',
      price: 0.25,
      saves: 0,
      count: 1,
      text: '1. Only one: 0.25 for 10 units, the cheapest',
    },
  },
  {
    values: { rows: [row('Sample', '0', '10'), row('Gift', '0', '25')], per: '1' },
    output: {
      best: 'Sample',
      price: 0,
      saves: 0,
      count: 2,
      text: '1. Sample: 0 for a unit, the cheapest\n2. Gift: 0 for a unit, the same price',
    },
  },
]

export const invalid = [
  { values: { rows: [] } },
  { values: { rows: [emptyRow()] } },
  { values: { rows: [row('A', '', '5')] } },
  { values: { rows: [row('A', '5', '')] } },
  { values: { rows: [row('A', '', '')] } },
  { values: { rows: [row('A', '5', '0')] } },
  { values: { rows: [row('A', '-5', '10')] } },
  { values: { rows: [row('A', '5', 'ten')] } },
  { values: { rows: [row('A', '2,5', '10')] } },
  { values: { rows: [row('A', '1e308', '1e-10')] } },
]
