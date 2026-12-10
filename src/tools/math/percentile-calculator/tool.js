// A percentile of a list of numbers, its quartiles, and where a value stands in it.
import { LIST_HINT, readNumbers } from '#lib/math/number-list.js'
import { PERCENTILE_METHODS, ascending, percentile, standing } from '#lib/math/statistics.js'
import { ToolError } from '#toolkit/tool-error.js'

export const inputs = [
  {
    id: 'numbers',
    type: 'textarea',
    label: 'Numbers',
    default: '15 20 35 40 50',
    description: LIST_HINT,
  },
  { id: 'percent', type: 'number', label: 'Percentile', default: 90, min: 0, max: 100 },
  { id: 'method', type: 'select', label: 'Method', data: PERCENTILE_METHODS, default: 'inclusive' },
  {
    id: 'value',
    type: 'text',
    label: 'Rank of this value (optional)',
    default: '',
    placeholder: '35',
  },
]

export const outputs = [
  { id: 'result', label: 'That percentile', significant: 10 },
  { id: 'q1', label: 'First quartile (25th)', significant: 10 },
  { id: 'median', label: 'Median (50th)', significant: 10 },
  { id: 'q3', label: 'Third quartile (75th)', significant: 10 },
  { id: 'iqr', label: 'Interquartile range', significant: 10 },
  { id: 'count', label: 'Count', decimals: 0 },
  { id: 'rank', label: 'Rank of the value' },
]

const NO_ANSWER = 'No answer by this method: too close to the end of the list'
const share = (part, whole) => `${Number(((part / whole) * 100).toPrecision(6))}%`

function rankText(numbers, text) {
  if (text.trim() === '') return 'No value given'
  const [value, ...more] = readNumbers(text)
  if (more.length > 0) throw new ToolError('Give one value to rank, not several.')
  const { below, equal } = standing(numbers, value)
  const total = numbers.length
  return `${share(below, total)} of the numbers are below it, ${share(below + equal, total)} at or below it`
}

export function calculate({ numbers: text, percent, method, value }) {
  const sorted = ascending(readNumbers(text))
  const at = (point) => percentile(sorted, point, method) ?? NO_ANSWER
  const [q1, q3] = [at(25), at(75)]
  return {
    result: at(percent),
    q1,
    median: at(50),
    q3,
    iqr: typeof q1 === 'number' && typeof q3 === 'number' ? q3 - q1 : NO_ANSWER,
    count: sorted.length,
    rank: rankText(sorted, value),
  }
}

export const examples = [
  {
    values: { numbers: '15 20 35 40 50', percent: 90 },
    results: { result: 46, q1: 20, median: 35, q3: 40, iqr: 20, count: 5, rank: 'No value given' },
  },
  {
    values: { numbers: '15 20 35 40 50', percent: 40, method: 'exclusive' },
    results: {
      result: 26.000000000000007,
      q1: 17.5,
      median: 35,
      q3: 45,
      iqr: 27.5,
      count: 5,
      rank: 'No value given',
    },
  },
  {
    values: { numbers: '15 20 35 40 50', percent: 40, method: 'nearest', value: '35' },
    results: {
      result: 20,
      q1: 20,
      median: 35,
      q3: 40,
      iqr: 20,
      count: 5,
      rank: '40% of the numbers are below it, 60% at or below it',
    },
  },
  {
    values: { numbers: '15 20 35 40 50', percent: 95, method: 'exclusive' },
    results: {
      result: 'No answer by this method: too close to the end of the list',
      q1: 17.5,
      median: 35,
      q3: 45,
      iqr: 27.5,
      count: 5,
      rank: 'No value given',
    },
  },
  {
    values: { numbers: '62, 71, 55, 88, 93, 71, 67, 79, 84, 90', percent: 75, value: '84' },
    results: {
      result: 87,
      q1: 68,
      median: 75,
      q3: 87,
      iqr: 19,
      count: 10,
      rank: '60% of the numbers are below it, 70% at or below it',
    },
  },
  {
    values: { numbers: '7 9', percent: 50, method: 'exclusive', value: '\u{2212}1' },
    results: {
      result: 8,
      q1: 'No answer by this method: too close to the end of the list',
      median: 8,
      q3: 'No answer by this method: too close to the end of the list',
      iqr: 'No answer by this method: too close to the end of the list',
      count: 2,
      rank: '0% of the numbers are below it, 0% at or below it',
    },
  },
]

export const invalid = [
  { values: { numbers: '' } },
  { values: { numbers: '1 2 3', value: 'high' } },
  { values: { numbers: '1 2 3', value: '1 2' } },
  { values: { numbers: '1 2 3', percent: 101 } },
  { values: { numbers: '1 2 3', percent: -1 } },
]
