// Mean, median, mode and range of a list of numbers, all at once.
import { LIST_HINT, readNumbers } from '#lib/math/number-list.js'
import { ascending, mean, median, modes, total, variance } from '#lib/math/statistics.js'

export const inputs = [
  {
    id: 'numbers',
    type: 'textarea',
    label: 'Numbers',
    default: '2 4 4 4 5 5 7 9',
    description: LIST_HINT,
  },
]

export const outputs = [
  { id: 'mean', label: 'Mean (average)', significant: 10 },
  { id: 'median', label: 'Median (middle)', significant: 10 },
  { id: 'mode', label: 'Mode (most frequent)' },
  { id: 'range', label: 'Range', significant: 10 },
  { id: 'smallest', label: 'Smallest', significant: 12 },
  { id: 'largest', label: 'Largest', significant: 12 },
  { id: 'count', label: 'Count', decimals: 0 },
  { id: 'sum', label: 'Sum', significant: 12 },
  { id: 'deviation', label: 'Standard deviation (sample, n \u{2212} 1)', significant: 10 },
]

const MOST_MODES = 10
const write = (number) => String(Number(number.toPrecision(12)))

function modeText(numbers) {
  const { values, times } = modes(numbers)
  if (values.length === 0) return 'None: every number appears once'
  if (values.length > MOST_MODES) return `${values.length} numbers appear ${times} times each`
  return `${values.map(write).join(', ')} (${times} times${values.length > 1 ? ' each' : ''})`
}

export function calculate({ numbers: text }) {
  const numbers = readNumbers(text)
  const sorted = ascending(numbers)
  return {
    mean: mean(numbers),
    median: median(sorted),
    mode: modeText(numbers),
    range: sorted.at(-1) - sorted[0],
    smallest: sorted[0],
    largest: sorted.at(-1),
    count: numbers.length,
    sum: total(numbers),
    deviation:
      numbers.length > 1 ? Math.sqrt(variance(numbers, true)) : 'Needs two numbers or more',
  }
}

export const examples = [
  {
    values: { numbers: '2 4 4 4 5 5 7 9' },
    results: {
      mean: 5,
      median: 4.5,
      mode: '4 (3 times)',
      range: 7,
      smallest: 2,
      largest: 9,
      count: 8,
      sum: 40,
      deviation: 2.138089935299395,
    },
  },
  {
    values: { numbers: '3, 1, 4, 1, 5, 9, 2, 6' },
    results: {
      mean: 3.875,
      median: 3.5,
      mode: '1 (2 times)',
      range: 8,
      smallest: 1,
      largest: 9,
      count: 8,
      sum: 31,
      deviation: 2.748376143938713,
    },
  },
  {
    values: { numbers: '10\n20\n30' },
    results: {
      mean: 20,
      median: 20,
      mode: 'None: every number appears once',
      range: 20,
      smallest: 10,
      largest: 30,
      count: 3,
      sum: 60,
      deviation: 10,
    },
  },
  {
    values: { numbers: '1 1 2 2 3' },
    results: {
      mean: 1.8,
      median: 2,
      mode: '1, 2 (2 times each)',
      range: 2,
      smallest: 1,
      largest: 3,
      count: 5,
      sum: 9,
      deviation: 0.8366600265340756,
    },
  },
  {
    values: { numbers: '42' },
    results: {
      mean: 42,
      median: 42,
      mode: 'None: every number appears once',
      range: 0,
      smallest: 42,
      largest: 42,
      count: 1,
      sum: 42,
      deviation: 'Needs two numbers or more',
    },
  },
  {
    values: { numbers: '1 1 2 2 3 3 4 4 5 5 6 6 7 7 8 8 9 9 10 10 11 11' },
    results: {
      mean: 6,
      median: 6,
      mode: '11 numbers appear 2 times each',
      range: 10,
      smallest: 1,
      largest: 11,
      count: 22,
      sum: 132,
      deviation: 3.236694374850748,
    },
  },
]

export const invalid = [{ values: { numbers: '' } }, { values: { numbers: 'a b c' } }]
