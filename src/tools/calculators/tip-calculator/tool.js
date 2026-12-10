// A tip on a bill, and each person's part of both.
import { MONEY, toCents, wholeCount } from '#lib/money/money.js'

export const inputs = [
  { id: 'bill', type: 'number', label: 'Bill', default: 50, min: 0 },
  { id: 'percent', type: 'number', label: 'Tip', default: 15, min: 0, suffix: '%' },
  { id: 'people', type: 'number', label: 'People', default: 1, min: 1, integer: true },
]

export const outputs = [
  { id: 'tip', label: 'Tip', ...MONEY },
  { id: 'total', label: 'Total with tip', ...MONEY },
  { id: 'each', label: 'Each person pays', ...MONEY },
  { id: 'tipEach', label: 'Tip per person', ...MONEY },
]

export function calculate({ bill, percent, people }) {
  wholeCount(people, 'The number of people')
  const tip = toCents((bill * percent) / 100)
  const total = toCents(bill + tip)
  return { tip, total, each: toCents(total / people), tipEach: toCents(tip / people) }
}

export const examples = [
  {
    values: { bill: 50, percent: 15, people: 1 },
    results: { tip: 7.5, total: 57.5, each: 57.5, tipEach: 7.5 },
  },
  {
    values: { bill: 84.6, percent: 20, people: 4 },
    results: { tip: 16.92, total: 101.52, each: 25.38, tipEach: 4.23 },
  },
  {
    values: { bill: 100, percent: 18, people: 3 },
    results: { tip: 18, total: 118, each: 39.33, tipEach: 6 },
  },
  {
    values: { bill: 32.4, percent: 0, people: 2 },
    results: { tip: 0, total: 32.4, each: 16.2, tipEach: 0 },
  },
]

export const invalid = [{ values: { people: 0 } }, { values: { people: 2.5 } }]
