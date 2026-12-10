// The VAT inside a price that includes it.
import { MONEY, removeTax } from '#lib/money/money.js'

export const inputs = [
  { id: 'gross', type: 'number', label: 'Price with VAT', default: 120 },
  { id: 'rate', type: 'number', label: 'VAT rate', default: 20, min: 0, suffix: '%' },
]

export const outputs = [
  { id: 'net', label: 'Price without VAT', ...MONEY },
  { id: 'vat', label: 'VAT', ...MONEY },
]

export function calculate({ gross, rate }) {
  const { price, tax } = removeTax(gross, rate)
  return { net: price, vat: tax }
}

export const examples = [
  { values: { gross: 120, rate: 20 }, results: { net: 100, vat: 20 } },
  { values: { gross: 59.49, rate: 19 }, results: { net: 49.99, vat: 9.5 } },
  { values: { gross: 99.99, rate: 21 }, results: { net: 82.64, vat: 17.35 } },
  { values: { gross: 80, rate: 0 }, results: { net: 80, vat: 0 } },
]
