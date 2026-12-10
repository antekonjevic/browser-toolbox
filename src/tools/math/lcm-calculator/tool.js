// The least common multiple of a list of whole numbers.
import { gcd, lcm } from '#lib/math/integers.js'
import { WHOLE_HINT, readNumbers, shown } from '#lib/math/number-list.js'
import { ToolError } from '#toolkit/tool-error.js'

export const inputs = [
  {
    id: 'numbers',
    type: 'textarea',
    label: 'Whole numbers',
    default: '4 6 10',
    description: WHOLE_HINT,
    rows: 2,
  },
]

export const outputs = [
  { id: 'lcm', label: 'Least common multiple', decimals: 0 },
  { id: 'times', label: 'Each number goes into it' },
  { id: 'gcd', label: 'Greatest common divisor', decimals: 0 },
]

const abs = (value) => (value < 0n ? -value : value)

export function calculate({ numbers: text }) {
  const numbers = readNumbers(text, { whole: true, fewest: 2 })
  if (numbers.includes(0n)) {
    throw new ToolError('0 has no multiples other than 0. Leave it out.')
  }
  const least = numbers.reduce(lcm)
  return {
    lcm: shown(least),
    times: numbers.map((number) => `${abs(number)} \u{d7} ${least / abs(number)}`).join(', '),
    gcd: shown(numbers.reduce(gcd)),
  }
}

export const examples = [
  { values: { numbers: '4 6 10' }, results: { lcm: 60, times: '4 × 15, 6 × 10, 10 × 6', gcd: 2 } },
  { values: { numbers: '12, 18' }, results: { lcm: 36, times: '12 × 3, 18 × 2', gcd: 6 } },
  { values: { numbers: '7\n13' }, results: { lcm: 91, times: '7 × 13, 13 × 7', gcd: 1 } },
  { values: { numbers: '-4 6' }, results: { lcm: 12, times: '4 × 3, 6 × 2', gcd: 2 } },
  {
    values: { numbers: '1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20' },
    results: {
      lcm: 232792560,
      times:
        '1 × 232792560, 2 × 116396280, 3 × 77597520, 4 × 58198140, 5 × 46558512, 6 × 38798760, 7 × 33256080, 8 × 29099070, 9 × 25865840, 10 × 23279256, 11 × 21162960, 12 × 19399380, 13 × 17907120, 14 × 16628040, 15 × 15519504, 16 × 14549535, 17 × 13693680, 18 × 12932920, 19 × 12252240, 20 × 11639628',
      gcd: 1,
    },
  },
  {
    values: { numbers: '4294967297 18446744073709551617' },
    results: {
      lcm: '79228162532711081671548469249',
      times: '4294967297 × 18446744073709551617, 18446744073709551617 × 4294967297',
      gcd: 1,
    },
  },
]

export const invalid = [
  { values: { numbers: '' } },
  { values: { numbers: '12' } },
  { values: { numbers: '4 0' } },
  { values: { numbers: '2.5 5' } },
]
