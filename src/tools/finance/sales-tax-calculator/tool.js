// Sales tax added to a price.
import { MONEY, addTax } from '#lib/money/money.js'

export const inputs = [
  { id: 'price', type: 'number', label: 'Price before tax', default: 100 },
  { id: 'rate', type: 'number', label: 'Sales tax rate', default: 8.25, min: 0, suffix: '%' },
]

export const outputs = [
  { id: 'tax', label: 'Sales tax', ...MONEY },
  { id: 'total', label: 'Total', ...MONEY },
]

export const calculate = ({ price, rate }) => addTax(price, rate)

export const examples = [
  { values: { price: 100, rate: 8.25 }, results: { tax: 8.25, total: 108.25 } },
  { values: { price: 19.99, rate: 6 }, results: { tax: 1.2, total: 21.19 } },
  { values: { price: 1499, rate: 9.5 }, results: { tax: 142.41, total: 1641.41 } },
  { values: { price: 45, rate: 0 }, results: { tax: 0, total: 45 } },
]
