// What savings grow to with compound interest and a deposit every month.
import { MONEY, futureValue, toCents } from '#lib/money/money.js'
import { finite } from '#toolkit/format.js'

export const inputs = [
  { id: 'start', type: 'number', label: 'Starting amount', default: 10000, min: 0 },
  { id: 'rate', type: 'number', label: 'Interest a year', default: 5, min: 0, suffix: '%' },
  { id: 'years', type: 'number', label: 'Years', default: 10, min: 0 },
  {
    id: 'times',
    type: 'select',
    label: 'Interest is added',
    data: [
      { value: '1', label: 'Once a year' },
      { value: '2', label: 'Twice a year' },
      { value: '4', label: 'Every quarter' },
      { value: '12', label: 'Every month' },
      { value: '365', label: 'Every day' },
    ],
    default: '12',
  },
  { id: 'deposit', type: 'number', label: 'Added at the end of every month', default: 0, min: 0 },
]

export const outputs = [
  { id: 'balance', label: 'Final balance', ...MONEY },
  { id: 'paid', label: 'Paid in', ...MONEY },
  { id: 'interest', label: 'Interest earned', ...MONEY },
  { id: 'effective', label: 'Effective rate a year', decimals: 3, suffix: '%' },
]

export function calculate({ start, rate, years, times, deposit }) {
  const perYear = Number(times)
  // What one year of interest comes to, however often it is added.
  const yearly = (1 + rate / 100 / perYear) ** perYear
  // Deposits arrive monthly, at the end of the month, so the sum is counted in months.
  const monthly = yearly ** (1 / 12) - 1
  const balance = toCents(finite(futureValue(start, deposit, monthly, years * 12)))
  const paid = toCents(start + deposit * years * 12)
  return {
    balance,
    paid,
    interest: toCents(balance - paid),
    effective: (yearly - 1) * 100,
  }
}

export const examples = [
  {
    values: { start: 10000, rate: 5, years: 10, times: '12', deposit: 0 },
    results: { balance: 16470.09, paid: 10000, interest: 6470.09, effective: 5.116189788173 },
  },
  {
    values: { start: 10000, rate: 5, years: 10, times: '1' },
    results: { balance: 16288.95, paid: 10000, interest: 6288.95, effective: 5 },
  },
  {
    values: { start: 0, rate: 7, years: 30, times: '12', deposit: 200 },
    results: { balance: 243994.2, paid: 72000, interest: 171994.2, effective: 7.229008085624 },
  },
  {
    values: { start: 500, rate: 0, years: 2, deposit: 50 },
    results: { balance: 1700, paid: 1700, interest: 0, effective: 0 },
  },
]
