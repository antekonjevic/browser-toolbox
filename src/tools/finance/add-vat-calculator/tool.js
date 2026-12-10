// VAT added to a price.
import { MONEY, addTax } from '#lib/money/money.js'

export const inputs = [
  { id: 'net', type: 'number', label: 'Price without VAT', default: 100 },
  { id: 'rate', type: 'number', label: 'VAT rate', default: 20, min: 0, suffix: '%' },
]

export const outputs = [
  { id: 'vat', label: 'VAT', ...MONEY },
  { id: 'gross', label: 'Price with VAT', ...MONEY },
]

export function calculate({ net, rate }) {
  const { tax, total } = addTax(net, rate)
  return { vat: tax, gross: total }
}

export const examples = [
  { values: { net: 100, rate: 20 }, results: { vat: 20, gross: 120 } },
  { values: { net: 49.99, rate: 19 }, results: { vat: 9.5, gross: 59.49 } },
  { values: { net: 1250, rate: 7.7 }, results: { vat: 96.25, gross: 1346.25 } },
  { values: { net: 80, rate: 0 }, results: { vat: 0, gross: 80 } },
]
