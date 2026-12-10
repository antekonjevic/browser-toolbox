// The commission on sales, and the pay with a base salary added.
import { MONEY, toCents } from '#lib/money/money.js'
import { finite } from '#toolkit/format.js'

export const inputs = [
  { id: 'sales', type: 'number', label: 'Sales', default: 25000, min: 0 },
  { id: 'rate', type: 'number', label: 'Commission', default: 5, min: 0, suffix: '%' },
  { id: 'base', type: 'number', label: 'Base pay', default: 0, min: 0 },
]

export const outputs = [
  { id: 'commission', label: 'Commission', ...MONEY },
  { id: 'total', label: 'Pay with the base', ...MONEY },
  { id: 'kept', label: 'Left of the sales after commission', ...MONEY },
  { id: 'share', label: 'Commission as a share of the pay', decimals: 1, suffix: '%' },
]

export function calculate({ sales, rate, base }) {
  const commission = toCents(finite((sales * rate) / 100))
  const total = toCents(finite(base + commission))
  return {
    commission,
    total,
    kept: toCents(sales - commission),
    share: total === 0 ? 0 : (commission / total) * 100,
  }
}

export const examples = [
  {
    values: { sales: 25000, rate: 5, base: 0 },
    results: { commission: 1250, total: 1250, kept: 23750, share: 100 },
  },
  {
    values: { sales: 48250.75, rate: 7.5, base: 2000 },
    results: { commission: 3618.81, total: 5618.81, kept: 44631.94, share: 64.40527442643548 },
  },
  {
    values: { sales: 350000, rate: 2.5, base: 0 },
    results: { commission: 8750, total: 8750, kept: 341250, share: 100 },
  },
  {
    values: { sales: 0, rate: 10, base: 1500 },
    results: { commission: 0, total: 1500, kept: 0, share: 0 },
  },
  {
    values: { sales: 1299.99, rate: 12, base: 0 },
    results: { commission: 156, total: 156, kept: 1143.99, share: 100 },
  },
]

export const invalid = [
  { values: { sales: 1e308, rate: 1e5 } },
  { values: { sales: 1e308, rate: 100, base: 1e308 } },
]
