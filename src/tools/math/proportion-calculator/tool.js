// The missing number of a proportion A / B = C / D.
import { ToolError } from '#toolkit/tool-error.js'

const known = (letter) => (values) => values.solve !== letter

export const inputs = [
  {
    id: 'solve',
    type: 'segmented',
    label: 'Missing number in A / B = C / D',
    data: [
      { value: 'a', label: 'A' },
      { value: 'b', label: 'B' },
      { value: 'c', label: 'C' },
      { value: 'd', label: 'D' },
    ],
    default: 'd',
  },
  { id: 'a', type: 'number', label: 'Number A', default: 2, show: known('a') },
  { id: 'b', type: 'number', label: 'Number B', default: 3, show: known('b') },
  { id: 'c', type: 'number', label: 'Number C', default: 8, show: known('c') },
  { id: 'd', type: 'number', label: 'Number D', default: 12, show: known('d') },
]

export const outputs = [
  { id: 'answer', label: 'The missing number', significant: 10 },
  { id: 'written', label: 'The proportion' },
  { id: 'check', label: 'Cross-multiplied' },
  { id: 'value', label: 'Each side is worth', significant: 10 },
]

const write = (value) => String(Number(value.toPrecision(10)))

// A / B = C / D, turned round for each missing number.
const SOLVE = {
  a: ({ b, c, d }) => (b * c) / d,
  b: ({ a, c, d }) => (a * d) / c,
  c: ({ a, b, d }) => (a * d) / b,
  d: ({ a, b, c }) => (b * c) / a,
}
// What must not be 0 for each: the numbers below the lines, and the divisor.
const NOT_ZERO = { a: ['b', 'd'], b: ['c', 'd'], c: ['b', 'd'], d: ['a', 'b'] }

export function calculate(values) {
  const missing = values.solve
  for (const letter of NOT_ZERO[missing]) {
    if (values[letter] === 0) {
      throw new ToolError(`${letter.toUpperCase()} cannot be 0 here: it would mean dividing by 0.`)
    }
  }
  const answer = SOLVE[missing](values)
  if (!Number.isFinite(answer)) throw new ToolError('Those numbers are too large.')
  if (answer === 0 && (missing === 'b' || missing === 'd')) {
    throw new ToolError(`${missing.toUpperCase()} would be 0, and nothing can be divided by 0.`)
  }
  const { a, b, c, d } = { ...values, [missing]: answer }
  return {
    answer,
    written: `${write(a)} / ${write(b)} = ${write(c)} / ${write(d)}`,
    check: `${write(a)} \u{d7} ${write(d)} = ${write(b)} \u{d7} ${write(c)} = ${write(a * d)}`,
    value: a / b,
  }
}

export const examples = [
  {
    values: { solve: 'd', a: 2, b: 3, c: 8 },
    results: {
      answer: 12,
      written: '2 / 3 = 8 / 12',
      check: '2 × 12 = 3 × 8 = 24',
      value: 0.6666666666666666,
    },
  },
  {
    values: { solve: 'a', b: 4, c: 15, d: 20 },
    results: { answer: 3, written: '3 / 4 = 15 / 20', check: '3 × 20 = 4 × 15 = 60', value: 0.75 },
  },
  {
    values: { solve: 'b', a: 5, c: 2, d: 7 },
    results: {
      answer: 17.5,
      written: '5 / 17.5 = 2 / 7',
      check: '5 × 7 = 17.5 × 2 = 35',
      value: 0.2857142857142857,
    },
  },
  {
    values: { solve: 'c', a: 1, b: 2.54, d: 100 },
    results: {
      answer: 39.37007874015748,
      written: '1 / 2.54 = 39.37007874 / 100',
      check: '1 × 100 = 2.54 × 39.37007874 = 100',
      value: 0.39370078740157477,
    },
  },
  {
    values: { solve: 'd', a: 3, b: 4, c: -9 },
    results: {
      answer: -12,
      written: '3 / 4 = -9 / -12',
      check: '3 × -12 = 4 × -9 = -36',
      value: 0.75,
    },
  },
]

export const invalid = [
  { values: { solve: 'd', a: 0, b: 3, c: 8 } },
  { values: { solve: 'a', b: 4, c: 15, d: 0 } },
  { values: { solve: 'b', a: 0, c: 2, d: 7 } },
  { values: { solve: 'd', a: 2, b: 3, c: 0 } },
  { values: { solve: 'c', a: 1e300, b: 1e-300, d: 1e300 } },
]
