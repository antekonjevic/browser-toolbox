// The greatest common divisor of a list of whole numbers.
import { divisorCount, divisors, factorize, gcd, lcm } from '#lib/math/integers.js'
import { WHOLE_HINT, readNumbers, shown } from '#lib/math/number-list.js'
import { ToolError } from '#toolkit/tool-error.js'

export const inputs = [
  {
    id: 'numbers',
    type: 'textarea',
    label: 'Whole numbers',
    default: '12 18 24',
    description: WHOLE_HINT,
    rows: 2,
  },
]

export const outputs = [
  { id: 'gcd', label: 'Greatest common divisor', decimals: 0 },
  { id: 'divided', label: 'The numbers divided by it' },
  { id: 'common', label: 'All divisors in common' },
  { id: 'lcm', label: 'Least common multiple', decimals: 0 },
]

const MOST_LISTED = 60
// Beyond this the divisors are not worked out: splitting the number takes too long.
const LARGEST_SPLIT = 10n ** 20n

function commonText(greatest) {
  if (greatest > LARGEST_SPLIT) return 'Too many digits to list'
  const factors = greatest === 1n ? [] : factorize(greatest)
  const count = divisorCount(factors)
  if (count > BigInt(MOST_LISTED)) return `${count} divisors: too many to list`
  return divisors(factors).join(', ')
}

export function calculate({ numbers: text }) {
  const numbers = readNumbers(text, { whole: true, fewest: 2 })
  const greatest = numbers.reduce(gcd)
  if (greatest === 0n)
    throw new ToolError('Every number is 0: they have no greatest common divisor.')
  return {
    gcd: shown(greatest),
    divided: numbers.map((number) => number / greatest).join(' : '),
    common: commonText(greatest),
    lcm: numbers.includes(0n) ? 'None: one of the numbers is 0' : shown(numbers.reduce(lcm)),
  }
}

export const examples = [
  {
    values: { numbers: '12 18 24' },
    results: { gcd: 6, divided: '2 : 3 : 4', common: '1, 2, 3, 6', lcm: 72 },
  },
  {
    values: { numbers: '48, 180' },
    results: { gcd: 12, divided: '4 : 15', common: '1, 2, 3, 4, 6, 12', lcm: 720 },
  },
  { values: { numbers: '17\n5' }, results: { gcd: 1, divided: '17 : 5', common: '1', lcm: 85 } },
  {
    values: { numbers: '-12 0 18' },
    results: {
      gcd: 6,
      divided: '-2 : 0 : 3',
      common: '1, 2, 3, 6',
      lcm: 'None: one of the numbers is 0',
    },
  },
  {
    values: { numbers: '720720 367567200' },
    results: {
      gcd: 720720,
      divided: '1 : 510',
      common: '240 divisors: too many to list',
      lcm: 367567200,
    },
  },
  {
    values: { numbers: '123456789012345678901234567890 987654321098765432109876543210' },
    results: {
      gcd: '9000000000900000000090',
      divided: '13717421 : 109739369',
      common: 'Too many digits to list',
      lcm: '13548070124980948012498094801236261410',
    },
  },
  {
    values: { numbers: '1000000000000000000000000 3000000000000000000000000' },
    results: {
      gcd: '1000000000000000000000000',
      divided: '1 : 3',
      common: 'Too many digits to list',
      lcm: '3000000000000000000000000',
    },
  },
]

export const invalid = [
  { values: { numbers: '' } },
  { values: { numbers: '12' } },
  { values: { numbers: '0 0' } },
  { values: { numbers: '1.5 3' } },
  { values: { numbers: 'six nine' } },
]
