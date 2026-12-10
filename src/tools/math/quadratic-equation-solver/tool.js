// The solutions of ax² + bx + c = 0.
import { ToolError } from '#toolkit/tool-error.js'

export const inputs = [
  { id: 'a', type: 'number', label: 'a (with x\u{b2})', default: 1 },
  { id: 'b', type: 'number', label: 'b (with x)', default: -3 },
  { id: 'c', type: 'number', label: 'c (alone)', default: 2 },
]

export const outputs = [
  { id: 'solutions', label: 'Solutions' },
  { id: 'exact', label: 'Exact form' },
  { id: 'kind', label: 'Kind of solutions' },
  { id: 'discriminant', label: 'Discriminant (b\u{b2} \u{2212} 4ac)', significant: 10 },
  { id: 'vertex', label: 'Vertex of the parabola' },
]

const MINUS = '\u{2212}'
const ROOT = '\u{221a}'
/** A number as text: ten significant digits, a real minus sign, and powers of ten written out. */
const write = (value) =>
  String(Number(value.toPrecision(10)) + 0)
    .replace(/e\+?(-?\d+)$/, ' \u{d7} 10^$1')
    .replaceAll('-', MINUS)

function gcd(a, b) {
  let [x, y] = [Math.abs(a), Math.abs(b)]
  while (y !== 0) [x, y] = [y, x % y]
  return x
}

/** A fraction of whole numbers in lowest terms: "3/2", "−2". */
function ratio(top, bottom) {
  const common = gcd(top, bottom) * Math.sign(bottom)
  const [over, under] = [top / common, bottom / common]
  return `${over}${under === 1 ? '' : `/${under}`}`.replace('-', MINUS)
}

// Whole coefficients up to this size keep every step of the exact form exact.
const EXACT_UP_TO = 1_000_000
const NOT_EXACT = 'Only for whole numbers a, b and c up to a million'

/**
 * The solutions with roots left standing, for whole coefficients:
 * (−1 ± √5) / 2, or 1 ± 2i. `square` is the discriminant.
 */
function exactForm(a, b, square) {
  // The largest square inside the discriminant comes out of the root.
  const size = Math.abs(square)
  let outside = 1
  let inside = size
  for (let trial = 2; trial * trial <= inside; trial++) {
    while (inside % (trial * trial) === 0) {
      inside /= trial * trial
      outside *= trial
    }
  }
  if (inside === 1 && square > 0) {
    // The smaller solution first, as in the decimal form.
    const tops = a > 0 ? [-b - outside, -b + outside] : [-b + outside, -b - outside]
    return `x = ${ratio(tops[0], 2 * a)} or x = ${ratio(tops[1], 2 * a)}`
  }
  const common = gcd(gcd(b, outside), 2 * a) * Math.sign(a)
  const [first, times, under] = [-b / common, outside / Math.abs(common), (2 * a) / common]
  const root = `${times === 1 ? '' : times}${square < 0 ? 'i' : ''}${inside === 1 ? '' : `${ROOT}${inside}`}`
  const top = first === 0 ? `\u{b1}${root}` : `${write(first)} \u{b1} ${root}`
  if (under === 1) return `x = ${top}`
  return `x = ${first === 0 ? top : `(${top})`} / ${under}`
}

export function calculate({ a, b, c }) {
  if (a === 0) {
    throw new ToolError(
      b === 0
        ? 'With a = 0 and b = 0 there is no x left to solve for.'
        : `With a = 0 this is a straight line, not a quadratic: bx + c = 0 gives x = ${write(-c / b)}.`,
    )
  }
  const square = b * b - 4 * a * c
  if (!Number.isFinite(square)) throw new ToolError('Those numbers are too large.')
  const whole = [a, b, c].every(
    (value) => Number.isInteger(value) && Math.abs(value) <= EXACT_UP_TO,
  )
  const middle = -b / (2 * a)
  const vertex = `(${write(middle)}, ${write(c - (b * b) / (4 * a))})`
  const common = { discriminant: square, vertex }
  if (square === 0) {
    return {
      solutions: `x = ${write(middle)}`,
      exact: whole ? `x = ${ratio(-b, 2 * a)}` : NOT_EXACT,
      kind: 'One real solution, counted twice',
      ...common,
    }
  }
  const exact = whole ? exactForm(a, b, square) : NOT_EXACT
  if (square < 0) {
    const imaginary = write(Math.sqrt(-square) / Math.abs(2 * a))
    const real = middle === 0 ? '' : `${write(middle)} `
    const part = imaginary === '1' ? 'i' : `${imaginary}i`
    return {
      solutions:
        middle === 0
          ? `x = ${part} or x = ${MINUS}${part}`
          : `x = ${real}+ ${part} or x = ${real}${MINUS} ${part}`,
      exact,
      kind: 'Two complex solutions: the parabola does not cross the x-axis',
      ...common,
    }
  }
  // The sum that loses no digits first, then the other root from the product of the two.
  const sum = -(b + (b < 0 ? -1 : 1) * Math.sqrt(square)) / 2
  const roots = [sum / a, c / sum].sort((x, y) => x - y)
  return {
    solutions: `x = ${write(roots[0])} or x = ${write(roots[1])}`,
    exact,
    kind: 'Two real solutions',
    ...common,
  }
}

export const examples = [
  {
    values: { a: 1, b: -3, c: 2 },
    results: {
      solutions: 'x = 1 or x = 2',
      exact: 'x = 1 or x = 2',
      kind: 'Two real solutions',
      discriminant: 1,
      vertex: '(1.5, −0.25)',
    },
  },
  {
    values: { a: 1, b: 1, c: -1 },
    results: {
      solutions: 'x = −1.618033989 or x = 0.6180339887',
      exact: 'x = (−1 ± √5) / 2',
      kind: 'Two real solutions',
      discriminant: 5,
      vertex: '(−0.5, −1.25)',
    },
  },
  {
    values: { a: 1, b: 2, c: 5 },
    results: {
      solutions: 'x = −1 + 2i or x = −1 − 2i',
      exact: 'x = −1 ± 2i',
      kind: 'Two complex solutions: the parabola does not cross the x-axis',
      discriminant: -16,
      vertex: '(−1, 4)',
    },
  },
  {
    values: { a: 1, b: -6, c: 9 },
    results: {
      solutions: 'x = 3',
      exact: 'x = 3',
      kind: 'One real solution, counted twice',
      discriminant: 0,
      vertex: '(3, 0)',
    },
  },
  {
    values: { a: 2, b: 0, c: -8 },
    results: {
      solutions: 'x = −2 or x = 2',
      exact: 'x = −2 or x = 2',
      kind: 'Two real solutions',
      discriminant: 64,
      vertex: '(0, −8)',
    },
  },
  {
    values: { a: 1, b: 0, c: 1 },
    results: {
      solutions: 'x = i or x = −i',
      exact: 'x = ±i',
      kind: 'Two complex solutions: the parabola does not cross the x-axis',
      discriminant: -4,
      vertex: '(0, 1)',
    },
  },
  {
    values: { a: 1, b: 0, c: 3 },
    results: {
      solutions: 'x = 1.732050808i or x = −1.732050808i',
      exact: 'x = ±i√3',
      kind: 'Two complex solutions: the parabola does not cross the x-axis',
      discriminant: -12,
      vertex: '(0, 3)',
    },
  },
  {
    values: { a: -2, b: 4, c: 3 },
    results: {
      solutions: 'x = −0.5811388301 or x = 2.58113883',
      exact: 'x = (2 ± √10) / 2',
      kind: 'Two real solutions',
      discriminant: 40,
      vertex: '(1, 5)',
    },
  },
  {
    values: { a: 4, b: 4, c: 1 },
    results: {
      solutions: 'x = −0.5',
      exact: 'x = −1/2',
      kind: 'One real solution, counted twice',
      discriminant: 0,
      vertex: '(−0.5, 0)',
    },
  },
  {
    values: { a: 0.5, b: -1.5, c: 1 },
    results: {
      solutions: 'x = 1 or x = 2',
      exact: 'Only for whole numbers a, b and c up to a million',
      kind: 'Two real solutions',
      discriminant: 0.25,
      vertex: '(1.5, −0.125)',
    },
  },
  {
    values: { a: 1, b: -100000000, c: 1 },
    results: {
      solutions: 'x = 1 × 10^−8 or x = 100000000',
      exact: 'Only for whole numbers a, b and c up to a million',
      kind: 'Two real solutions',
      discriminant: 9999999999999996,
      vertex: '(50000000, −2500000000000000)',
    },
  },
  {
    values: { a: 3, b: 0, c: 0 },
    results: {
      solutions: 'x = 0',
      exact: 'x = 0',
      kind: 'One real solution, counted twice',
      discriminant: 0,
      vertex: '(0, 0)',
    },
  },
  {
    values: { a: 2, b: 2, c: 5 },
    results: {
      solutions: 'x = −0.5 + 1.5i or x = −0.5 − 1.5i',
      exact: 'x = (−1 ± 3i) / 2',
      kind: 'Two complex solutions: the parabola does not cross the x-axis',
      discriminant: -36,
      vertex: '(−0.5, 4.5)',
    },
  },
  {
    values: { a: 1, b: 0, c: -12 },
    results: {
      solutions: 'x = −3.464101615 or x = 3.464101615',
      exact: 'x = ±2√3',
      kind: 'Two real solutions',
      discriminant: 48,
      vertex: '(0, −12)',
    },
  },
  {
    values: { a: 1, b: 5, c: 0 },
    results: {
      solutions: 'x = −5 or x = 0',
      exact: 'x = −5 or x = 0',
      kind: 'Two real solutions',
      discriminant: 25,
      vertex: '(−2.5, −6.25)',
    },
  },
  {
    values: { a: 1.5, b: 0, c: 6 },
    results: {
      solutions: 'x = 2i or x = −2i',
      exact: 'Only for whole numbers a, b and c up to a million',
      kind: 'Two complex solutions: the parabola does not cross the x-axis',
      discriminant: -36,
      vertex: '(0, 6)',
    },
  },
  {
    values: { a: 6, b: -5, c: 1 },
    results: {
      solutions: 'x = 0.3333333333 or x = 0.5',
      exact: 'x = 1/3 or x = 1/2',
      kind: 'Two real solutions',
      discriminant: 1,
      vertex: '(0.4166666667, −0.04166666667)',
    },
  },
  {
    values: { a: -1, b: 1, c: 6 },
    results: {
      solutions: 'x = −2 or x = 3',
      exact: 'x = −2 or x = 3',
      kind: 'Two real solutions',
      discriminant: 25,
      vertex: '(0.5, 6.25)',
    },
  },
  {
    values: { a: 1, b: 2000000, c: 1 },
    results: {
      solutions: 'x = −2000000 or x = −5 × 10^−7',
      exact: 'Only for whole numbers a, b and c up to a million',
      kind: 'Two real solutions',
      discriminant: 3999999999996,
      vertex: '(−1000000, −1000000000000)',
    },
  },
  {
    values: { a: 1, b: 0, c: -1e-20 },
    results: {
      solutions: 'x = −1 × 10^−10 or x = 1 × 10^−10',
      exact: 'Only for whole numbers a, b and c up to a million',
      kind: 'Two real solutions',
      discriminant: 4e-20,
      vertex: '(0, −1 × 10^−20)',
    },
  },
  {
    values: { a: 2, b: 0, c: -3 },
    results: {
      solutions: 'x = −1.224744871 or x = 1.224744871',
      exact: 'x = ±√6 / 2',
      kind: 'Two real solutions',
      discriminant: 24,
      vertex: '(0, −3)',
    },
  },
  {
    values: { a: 0.5, b: 1, c: 0.5 },
    results: {
      solutions: 'x = −1',
      exact: 'Only for whole numbers a, b and c up to a million',
      kind: 'One real solution, counted twice',
      discriminant: 0,
      vertex: '(−1, 0)',
    },
  },
]

export const invalid = [
  { values: { a: 0, b: 2, c: 4 } },
  { values: { a: 0, b: 0, c: 4 } },
  { values: { a: 1e200, b: 1e200, c: 1e200 } },
]
