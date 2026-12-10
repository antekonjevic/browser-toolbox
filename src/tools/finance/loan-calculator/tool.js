// The monthly payment of a loan repaid in equal payments, and what it costs.
import { MONEY, loanPayment, toCents } from '#lib/money/money.js'
import { finite } from '#toolkit/format.js'
import { ToolError } from '#toolkit/tool-error.js'

export const inputs = [
  { id: 'amount', type: 'number', label: 'Loan amount', default: 20000, min: 0 },
  { id: 'rate', type: 'number', label: 'Interest a year', default: 6, min: 0, suffix: '%' },
  { id: 'term', type: 'number', label: 'Term', default: 5, min: 0 },
  {
    id: 'unit',
    type: 'segmented',
    label: 'Term in',
    data: [
      { value: 'years', label: 'Years' },
      { value: 'months', label: 'Months' },
    ],
    default: 'years',
  },
]

export const outputs = [
  { id: 'payment', label: 'Monthly payment', ...MONEY },
  { id: 'total', label: 'Total paid', ...MONEY },
  { id: 'interest', label: 'Total interest', ...MONEY },
  { id: 'count', label: 'Payments', decimals: 0 },
]

export function calculate({ amount, rate, term, unit }) {
  // Half a year is six payments; a term that is no whole number of months is not a term.
  const count = Math.round((unit === 'years' ? term * 12 : term) * 1e6) / 1e6
  if (!Number.isInteger(count) || count < 1) {
    throw new ToolError('The term must come to a whole number of months, 1 or more.')
  }
  const payment = finite(loanPayment(amount, rate / 1200, count))
  const total = toCents(payment * count)
  return { payment: toCents(payment), total, interest: toCents(total - amount), count }
}

export const examples = [
  {
    values: { amount: 20000, rate: 6, term: 5, unit: 'years' },
    results: { payment: 386.66, total: 23199.36, interest: 3199.36, count: 60 },
  },
  {
    values: { amount: 200000, rate: 6.5, term: 30 },
    results: { payment: 1264.14, total: 455088.98, interest: 255088.98, count: 360 },
  },
  {
    values: { amount: 1200, rate: 0, term: 12, unit: 'months' },
    results: { payment: 100, total: 1200, interest: 0, count: 12 },
  },
  {
    values: { amount: 7500, rate: 9.9, term: 2.5 },
    results: { payment: 283.24, total: 8497.11, interest: 997.11, count: 30 },
  },
]

export const invalid = [
  { values: { term: 0 } },
  { values: { term: 2.3 } },
  { values: { term: 6.5, unit: 'months' } },
]
