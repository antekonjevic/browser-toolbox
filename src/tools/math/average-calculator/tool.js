// The average of a list of numbers, and the two other means.
import { LIST_HINT, readNumbers } from '#lib/math/number-list.js'
import { geometricMean, harmonicMean, mean, total } from '#lib/math/statistics.js'

export const inputs = [
  {
    id: 'numbers',
    type: 'textarea',
    label: 'Numbers',
    default: '4 8 15 16 23 42',
    description: LIST_HINT,
  },
]

export const outputs = [
  { id: 'mean', label: 'Average (mean)', significant: 10 },
  { id: 'sum', label: 'Sum', significant: 12 },
  { id: 'count', label: 'Count', decimals: 0 },
  { id: 'smallest', label: 'Smallest', significant: 12 },
  { id: 'largest', label: 'Largest', significant: 12 },
  { id: 'geometric', label: 'Geometric mean', significant: 10 },
  { id: 'harmonic', label: 'Harmonic mean', significant: 10 },
]

const POSITIVE_ONLY = 'Only for numbers above 0'

export function calculate({ numbers: text }) {
  const numbers = readNumbers(text)
  const positive = numbers.every((number) => number > 0)
  return {
    mean: mean(numbers),
    sum: total(numbers),
    count: numbers.length,
    smallest: Math.min(...numbers),
    largest: Math.max(...numbers),
    geometric: positive ? geometricMean(numbers) : POSITIVE_ONLY,
    harmonic: positive ? harmonicMean(numbers) : POSITIVE_ONLY,
  }
}

export const examples = [
  {
    values: { numbers: '4 8 15 16 23 42' },
    results: {
      mean: 18,
      sum: 108,
      count: 6,
      smallest: 4,
      largest: 42,
      geometric: 13.965496846231598,
      harmonic: 10.49952447805806,
    },
  },
  {
    values: { numbers: '7.5, 8, 6.5, 9' },
    results: {
      mean: 7.75,
      sum: 31,
      count: 4,
      smallest: 6.5,
      largest: 9,
      geometric: 7.697093800545406,
      harmonic: 7.643936300530829,
    },
  },
  {
    values: { numbers: '-3\n0\n3\n10' },
    results: {
      mean: 2.5,
      sum: 10,
      count: 4,
      smallest: -3,
      largest: 10,
      geometric: 'Only for numbers above 0',
      harmonic: 'Only for numbers above 0',
    },
  },
  {
    values: { numbers: '2 8' },
    results: { mean: 5, sum: 10, count: 2, smallest: 2, largest: 8, geometric: 4, harmonic: 3.2 },
  },
  {
    values: { numbers: '0.1 0.2 0.3' },
    results: {
      mean: 0.19999999999999998,
      sum: 0.6,
      count: 3,
      smallest: 0.1,
      largest: 0.3,
      geometric: 0.18171205928321393,
      harmonic: 0.16363636363636364,
    },
  },
]

export const invalid = [
  { values: { numbers: '' } },
  { values: { numbers: '1 two 3' } },
  { values: { numbers: '1,5 2,5' } },
]
