// A bill shared equally, with each share rounded up to a coin that exists.
import { MONEY, roundUpTo, toCents, wholeCount } from '#lib/money/money.js'

export const inputs = [
  { id: 'bill', type: 'number', label: 'Bill', default: 120, min: 0 },
  { id: 'people', type: 'number', label: 'People', default: 4, min: 1, integer: true },
  { id: 'percent', type: 'number', label: 'Tip', default: 0, min: 0, suffix: '%' },
  {
    id: 'step',
    type: 'select',
    label: 'Round each share up to',
    data: [
      { value: '0.01', label: '0.01' },
      { value: '0.1', label: '0.10' },
      { value: '0.5', label: '0.50' },
      { value: '1', label: '1' },
      { value: '5', label: '5' },
    ],
    default: '0.01',
  },
]

export const outputs = [
  { id: 'total', label: 'Bill with tip', ...MONEY },
  { id: 'each', label: 'Each person pays', ...MONEY },
  { id: 'collected', label: 'Collected', ...MONEY },
  { id: 'over', label: 'Left over', ...MONEY },
]

export function calculate({ bill, people, percent, step }) {
  wholeCount(people, 'The number of people')
  const total = toCents(bill * (1 + percent / 100))
  // Shares are rounded up, so that together they always cover the bill.
  const each = roundUpTo(total / people, Number(step))
  const collected = toCents(each * people)
  return { total, each, collected, over: toCents(collected - total) }
}

export const examples = [
  {
    values: { bill: 120, people: 4 },
    results: { total: 120, each: 30, collected: 120, over: 0 },
  },
  {
    values: { bill: 100, people: 3 },
    results: { total: 100, each: 33.34, collected: 100.02, over: 0.02 },
  },
  {
    values: { bill: 86.4, people: 5, percent: 10, step: '0.5' },
    results: { total: 95.04, each: 19.5, collected: 97.5, over: 2.46 },
  },
  {
    values: { bill: 61.7, people: 2, step: '1' },
    results: { total: 61.7, each: 31, collected: 62, over: 0.3 },
  },
  {
    values: { bill: 233, people: 7, percent: 12.5, step: '5' },
    results: { total: 262.13, each: 40, collected: 280, over: 17.87 },
  },
]

export const invalid = [{ values: { people: 0 } }, { values: { people: 1.5 } }]
