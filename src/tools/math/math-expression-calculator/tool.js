// A calculator for whole expressions, a calculation on each line.
import { evaluateLines } from '#lib/math/expression.js'

export const inputLabel = 'Calculations'
export const outputLabel = 'Results'
export const inputHint =
  'One calculation a line, with + - * / ^ ! and brackets. 200 + 10% is 220 and 20% of 50 is 10; 17 mod 5 is 2. ' +
  'Write x = 5 to name a value; ans is the last result. A line that starts with # is a note. ' +
  'Functions: sqrt, cbrt, root, abs, sign, round, floor, ceil, trunc, exp, ln, log (base 10), log2, pow, min, max, ' +
  'sum, avg, hypot, gcd, lcm, fact, ncr, npr, deg, rad, sin, cos, tan, asin, acos, atan, sinh, cosh, tanh. ' +
  'Constants: pi, e, tau, phi.'

export const options = [
  {
    id: 'angles',
    type: 'segmented',
    label: 'Angles in',
    data: [
      { value: 'radians', label: 'Radians' },
      { value: 'degrees', label: 'Degrees' },
    ],
    default: 'radians',
  },
  {
    id: 'show',
    type: 'segmented',
    label: 'Show',
    data: [
      { value: 'both', label: '2 + 2 = 4' },
      { value: 'result', label: 'Only 4' },
    ],
    default: 'both',
  },
  { id: 'separators', type: 'switch', label: 'Commas between thousands', default: false },
]

export const run = (input, { angles, show, separators }) =>
  evaluateLines(input, {
    degrees: angles === 'degrees',
    bare: show === 'result',
    separators,
  }).join('\n')

export const examples = [
  { input: '(12 + 8) * 3 / 4', output: '(12 + 8) * 3 / 4 = 15' },
  {
    input: '2^10\nsqrt(2)\n5!\n0.1 + 0.2\n200 + 15%\n20% of 80\n17 mod 5',
    output:
      '2^10 = 1024\nsqrt(2) = 1.41421356237\n5! = 120\n0.1 + 0.2 = 0.3\n200 + 15% = 230\n20% of 80 = 16\n17 mod 5 = 2',
  },
  {
    input: '# A room\nwidth = 4.2\nlength = 5.5\nwidth * length\nans * 2.4',
    output: '# A room\nwidth = 4.2\nlength = 5.5\nwidth * length = 23.1\nans * 2.4 = 55.44',
  },
  {
    input: 'sin(30)\ncos(60)\natan(1)',
    options: { angles: 'degrees', show: 'result' },
    output: '0.5\n0.5\n45',
  },
  {
    input: '2pi * 6371\n12 \u{d7} 12 \u{f7} 5\n\u{221a}144',
    output: '2pi * 6371 = 40030.173592\n12 \u{d7} 12 \u{f7} 5 = 28.8\n\u{221a}144 = 12',
  },
  {
    input: '36000 * 12\n2^40',
    options: { separators: true },
    output: '36000 * 12 = 432,000\n2^40 = 1,099,511,627,776',
  },
]

export const invalid = ['2 +', '1 / 0', 'sqrt(-1)', 'hello', '2 + 2\n(3', 'alert(1)', '1 = 2']
