// A discount three ways: the sale price, the percentage off, or the price before.
import { MONEY, toCents } from '#lib/money/money.js'
import { finite } from '#toolkit/format.js'
import { ToolError } from '#toolkit/tool-error.js'

const known =
  (...modes) =>
  (values) =>
    modes.includes(values.know)

export const inputs = [
  {
    id: 'know',
    // Three long choices: side by side they are wider than a phone.
    type: 'select',
    label: 'I know',
    data: [
      { value: 'percent', label: 'Price and percent off' },
      { value: 'sale', label: 'Price and sale price' },
      { value: 'original', label: 'Sale price and percent off' },
    ],
    default: 'percent',
  },
  {
    id: 'price',
    type: 'number',
    label: 'Original price',
    default: 80,
    min: 0,
    show: known('percent', 'sale'),
  },
  {
    id: 'off',
    type: 'number',
    label: 'Discount',
    default: 25,
    min: 0,
    max: 100,
    suffix: '%',
    show: known('percent', 'original'),
  },
  {
    id: 'sale',
    type: 'number',
    label: 'Sale price',
    default: 60,
    min: 0,
    show: known('sale', 'original'),
  },
]

export const outputs = [
  { id: 'salePrice', label: 'Sale price', ...MONEY },
  { id: 'saved', label: 'You save', ...MONEY },
  { id: 'percent', label: 'Discount', decimals: 2, suffix: '%' },
  { id: 'original', label: 'Original price', ...MONEY },
]

const SOLVE = {
  percent({ price, off }) {
    const saved = toCents((price * off) / 100)
    return { salePrice: toCents(price - saved), saved, percent: off, original: price }
  },
  sale({ price, sale }) {
    if (price === 0) throw new ToolError('The original price must be above 0.')
    if (sale > price) {
      throw new ToolError('The sale price is above the original price: that is no discount.')
    }
    const saved = toCents(price - sale)
    return { salePrice: sale, saved, percent: (saved / price) * 100, original: price }
  },
  original({ sale, off }) {
    if (off === 100) {
      throw new ToolError('With 100% off, any original price gives the same sale price of 0.')
    }
    const original = toCents(finite(sale / (1 - off / 100)))
    return { salePrice: sale, saved: toCents(original - sale), percent: off, original }
  },
}

export function calculate(values) {
  return SOLVE[values.know](values)
}

export const examples = [
  {
    values: { know: 'percent', price: 80, off: 25 },
    results: { salePrice: 60, saved: 20, percent: 25, original: 80 },
  },
  {
    values: { know: 'percent', price: 19.99, off: 15 },
    results: { salePrice: 16.99, saved: 3, percent: 15, original: 19.99 },
  },
  {
    values: { know: 'sale', price: 120, sale: 90 },
    results: { salePrice: 90, saved: 30, percent: 25, original: 120 },
  },
  {
    values: { know: 'sale', price: 49.95, sale: 34.5 },
    results: { salePrice: 34.5, saved: 15.45, percent: 30.930930930930927, original: 49.95 },
  },
  {
    values: { know: 'original', sale: 60, off: 25 },
    results: { salePrice: 60, saved: 20, percent: 25, original: 80 },
  },
  {
    values: { know: 'original', sale: 13.99, off: 30 },
    results: { salePrice: 13.99, saved: 6, percent: 30, original: 19.99 },
  },
  {
    values: { know: 'percent', price: 250, off: 100 },
    results: { salePrice: 0, saved: 250, percent: 100, original: 250 },
  },
]

export const invalid = [
  { values: { know: 'sale', price: 0, sale: 0 } },
  { values: { know: 'sale', price: 50, sale: 60 } },
  { values: { know: 'original', sale: 10, off: 100 } },
  { values: { know: 'original', sale: 1e308, off: 99.9999 } },
]
