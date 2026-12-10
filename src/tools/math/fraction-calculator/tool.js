// The four operations on two fractions, worked out exactly.
import {
  add,
  divide,
  fraction,
  fractionText,
  mixedText,
  multiply,
  readFraction,
  repeating,
  subtract,
  toNumber,
} from '#lib/math/fractions.js'
import { lcm } from '#lib/math/integers.js'

const SHAPES = 'As 3/4, 1 1/2 or 0.75'

export const inputs = [
  { id: 'first', type: 'text', label: 'First fraction', default: '1/2', description: SHAPES },
  {
    id: 'operation',
    type: 'segmented',
    label: 'Operation',
    data: [
      { value: 'add', label: '+' },
      { value: 'subtract', label: '\u{2212}' },
      { value: 'multiply', label: '\u{d7}' },
      { value: 'divide', label: '\u{f7}' },
    ],
    default: 'add',
  },
  { id: 'second', type: 'text', label: 'Second fraction', default: '1/3', description: SHAPES },
]

export const outputs = [
  { id: 'result', label: 'Answer, in lowest terms' },
  { id: 'mixed', label: 'As a mixed number' },
  { id: 'decimal', label: 'As a decimal', significant: 10 },
  { id: 'repeats', label: 'Digits after the point' },
  { id: 'working', label: 'Working' },
]

const SIGNS = { add: '+', subtract: '\u{2212}', multiply: '\u{d7}', divide: '\u{f7}' }
const OPERATIONS = { add, subtract, multiply, divide }
/** A fraction as written in the working: whole numbers without a line below. */
const over = ({ top, bottom }) =>
  (bottom === 1n ? `${top}` : `${top}/${bottom}`).replace('-', '\u{2212}')

/** How the answer comes about, in one line; a step that changes nothing is left out. */
function working(operation, a, b, result) {
  const steps = [`${over(a)} ${SIGNS[operation]} ${over(b)}`]
  if (operation === 'multiply') {
    steps.push(over({ top: a.top * b.top, bottom: a.bottom * b.bottom }))
  } else if (operation === 'divide') {
    // Dividing is multiplying by the fraction turned over.
    const turned = fraction(b.bottom, b.top)
    steps.push(`${over(a)} \u{d7} ${over(turned)}`)
    steps.push(over({ top: a.top * turned.top, bottom: a.bottom * turned.bottom }))
  } else {
    // Both over the least common denominator.
    const common = lcm(a.bottom, b.bottom)
    const [left, right] = [a, b].map(({ top, bottom }) => ({
      top: (top * common) / bottom,
      bottom: common,
    }))
    steps.push(`${over(left)} ${SIGNS[operation]} ${over(right)}`)
    const sum = operation === 'add' ? left.top + right.top : left.top - right.top
    steps.push(over({ top: sum, bottom: common }))
  }
  steps.push(over(result))
  return steps.filter((step, index) => step !== steps[index - 1]).join(' = ')
}

function repeatsText(result) {
  const digits = repeating(result)
  if (digits === null) return 'A long block of digits repeats'
  if (digits.block === '') {
    return digits.once === '' ? 'None: a whole number' : 'They end: an exact decimal'
  }
  const block =
    digits.block.length === 1
      ? `the digit ${digits.block} repeats`
      : `the digits ${digits.block} repeat`
  const text = digits.once === '' ? block : `after ${digits.once}, ${block}`
  return `${text.charAt(0).toUpperCase()}${text.slice(1)} for ever`
}

export function calculate({ first, operation, second }) {
  const a = readFraction(first, 'The first fraction')
  const b = readFraction(second, 'The second fraction')
  const result = OPERATIONS[operation](a, b)
  return {
    result: fractionText(result),
    mixed: mixedText(result),
    decimal: toNumber(result),
    repeats: repeatsText(result),
    working: working(operation, a, b, result),
  }
}

export const examples = [
  {
    values: { first: '1/2', operation: 'add', second: '1/3' },
    results: {
      result: '5/6',
      mixed: '5/6',
      decimal: 0.8333333333333334,
      repeats: 'After 8, the digit 3 repeats for ever',
      working: '1/2 + 1/3 = 3/6 + 2/6 = 5/6',
    },
  },
  {
    values: { first: '3/4', operation: 'subtract', second: '5/6' },
    results: {
      result: '-1/12',
      mixed: '-1/12',
      decimal: -0.08333333333333333,
      repeats: 'After 08, the digit 3 repeats for ever',
      working: '3/4 − 5/6 = 9/12 − 10/12 = −1/12',
    },
  },
  {
    values: { first: '2/3', operation: 'multiply', second: '9/4' },
    results: {
      result: '3/2',
      mixed: '1 1/2',
      decimal: 1.5,
      repeats: 'They end: an exact decimal',
      working: '2/3 × 9/4 = 18/12 = 3/2',
    },
  },
  {
    values: { first: '1 1/2', operation: 'divide', second: '3/8' },
    results: {
      result: '4',
      mixed: '4',
      decimal: 4,
      repeats: 'None: a whole number',
      working: '3/2 ÷ 3/8 = 3/2 × 8/3 = 24/6 = 4',
    },
  },
  {
    values: { first: '0.75', operation: 'add', second: '-1/4' },
    results: {
      result: '1/2',
      mixed: '1/2',
      decimal: 0.5,
      repeats: 'They end: an exact decimal',
      working: '3/4 + −1/4 = 2/4 = 1/2',
    },
  },
  {
    values: { first: '22', operation: 'divide', second: '7' },
    results: {
      result: '22/7',
      mixed: '3 1/7',
      decimal: 3.142857142857143,
      repeats: 'The digits 142857 repeat for ever',
      working: '22 ÷ 7 = 22 × 1/7 = 22/7',
    },
  },
  {
    values: { first: '1', operation: 'divide', second: '97' },
    results: {
      result: '1/97',
      mixed: '1/97',
      decimal: 0.010309278350515464,
      repeats: 'A long block of digits repeats',
      working: '1 ÷ 97 = 1 × 1/97 = 1/97',
    },
  },
  {
    values: { first: '-2 1/3', operation: 'multiply', second: '3' },
    results: {
      result: '-7',
      mixed: '-7',
      decimal: -7,
      repeats: 'None: a whole number',
      working: '−7/3 × 3 = −21/3 = −7',
    },
  },
  {
    values: { first: '1/6', operation: 'add', second: '0' },
    results: {
      result: '1/6',
      mixed: '1/6',
      decimal: 0.16666666666666666,
      repeats: 'After 1, the digit 6 repeats for ever',
      working: '1/6 + 0 = 1/6 + 0/6 = 1/6',
    },
  },
]

export const invalid = [
  { values: { first: '' } },
  { values: { first: '1/0' } },
  { values: { second: 'half' } },
  { values: { operation: 'divide', second: '0' } },
  { values: { first: '1/2/3' } },
]
