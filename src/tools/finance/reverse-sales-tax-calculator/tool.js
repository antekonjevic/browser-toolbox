// The price before sales tax, from a total that includes it.
import { MONEY, removeTax } from '#lib/money/money.js'

export const inputs = [
  { id: 'total', type: 'number', label: 'Total with tax', default: 108.25 },
  { id: 'rate', type: 'number', label: 'Sales tax rate', default: 8.25, min: 0, suffix: '%' },
]

export const outputs = [
  { id: 'price', label: 'Price before tax', ...MONEY },
  { id: 'tax', label: 'Sales tax', ...MONEY },
]

export const calculate = ({ total, rate }) => removeTax(total, rate)

export const examples = [
  { values: { total: 108.25, rate: 8.25 }, results: { price: 100, tax: 8.25 } },
  { values: { total: 21.19, rate: 6 }, results: { price: 19.99, tax: 1.2 } },
  { values: { total: 1641.41, rate: 9.5 }, results: { price: 1499, tax: 142.41 } },
  { values: { total: 45, rate: 0 }, results: { price: 45, tax: 0 } },
]
