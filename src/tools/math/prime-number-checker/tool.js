// Whether a number is prime, and what it is made of if not.
import { COMMA_RULE, commasFit } from '#lib/math/grouping.js'
import {
  divisorCount,
  factorText,
  factorize,
  isPrime,
  nextPrime,
  previousPrime,
} from '#lib/math/integers.js'
import { shown } from '#lib/math/number-list.js'
import { ToolError } from '#toolkit/tool-error.js'

const MOST_DIGITS = 20

export const inputs = [
  {
    id: 'number',
    type: 'text',
    label: 'Whole number',
    default: '97',
    description: `Up to ${MOST_DIGITS} digits`,
  },
]

export const outputs = [
  { id: 'verdict', label: 'Is it prime?' },
  { id: 'factors', label: 'Prime factors' },
  { id: 'divisors', label: 'Number of divisors', decimals: 0 },
  { id: 'before', label: 'The prime before it', decimals: 0 },
  { id: 'after', label: 'The prime after it', decimals: 0 },
]

function read(text) {
  if (!commasFit(text)) throw new ToolError(COMMA_RULE)
  const digits = text.trim().replace(/[,\s_]/g, '')
  if (!/^[+-]?\d+$/.test(digits)) {
    throw new ToolError(
      /^[+-]?\d*\.\d+$/.test(digits)
        ? 'Only whole numbers can be prime.'
        : 'Enter a whole number, such as 97.',
    )
  }
  if (digits.replace(/^[+-]?0*/, '').length > MOST_DIGITS) {
    throw new ToolError(`That has more than ${MOST_DIGITS} digits.`)
  }
  return BigInt(digits)
}

export function calculate({ number: text }) {
  const number = read(text)
  const before = previousPrime(number)
  const around = {
    before: before === null ? 'None: 2 is the first prime' : shown(before),
    after: shown(nextPrime(number)),
  }
  if (number < 2n) {
    return {
      verdict: 'Not prime: the primes start at 2',
      factors: 'None',
      divisors: number === 1n ? 1 : 'Not counted below 1',
      ...around,
    }
  }
  if (isPrime(number)) {
    return { verdict: 'Prime', factors: `${number} (itself)`, divisors: 2, ...around }
  }
  const factors = factorize(number)
  return {
    verdict: `Not prime: it can be divided by ${factors[0][0]}`,
    factors: factorText(factors),
    divisors: shown(divisorCount(factors)),
    ...around,
  }
}

export const examples = [
  {
    values: { number: '97' },
    results: { verdict: 'Prime', factors: '97 (itself)', divisors: 2, before: 89, after: 101 },
  },
  {
    values: { number: '91' },
    results: {
      verdict: 'Not prime: it can be divided by 7',
      factors: '7 × 13',
      divisors: 4,
      before: 89,
      after: 97,
    },
  },
  {
    values: { number: '360' },
    results: {
      verdict: 'Not prime: it can be divided by 2',
      factors: '2^3 × 3^2 × 5',
      divisors: 24,
      before: 359,
      after: 367,
    },
  },
  {
    values: { number: '2' },
    results: {
      verdict: 'Prime',
      factors: '2 (itself)',
      divisors: 2,
      before: 'None: 2 is the first prime',
      after: 3,
    },
  },
  {
    values: { number: '1' },
    results: {
      verdict: 'Not prime: the primes start at 2',
      factors: 'None',
      divisors: 1,
      before: 'None: 2 is the first prime',
      after: 2,
    },
  },
  {
    values: { number: '0' },
    results: {
      verdict: 'Not prime: the primes start at 2',
      factors: 'None',
      divisors: 'Not counted below 1',
      before: 'None: 2 is the first prime',
      after: 2,
    },
  },
  {
    values: { number: '-7' },
    results: {
      verdict: 'Not prime: the primes start at 2',
      factors: 'None',
      divisors: 'Not counted below 1',
      before: 'None: 2 is the first prime',
      after: 2,
    },
  },
  {
    values: { number: '1,000,000,007' },
    results: {
      verdict: 'Prime',
      factors: '1000000007 (itself)',
      divisors: 2,
      before: 999999937,
      after: 1000000009,
    },
  },
  {
    values: { number: '999999999999999999' },
    results: {
      verdict: 'Not prime: it can be divided by 3',
      factors: '3^4 × 7 × 11 × 13 × 19 × 37 × 52579 × 333667',
      divisors: 640,
      before: '999999999999999989',
      after: '1000000000000000003',
    },
  },
  {
    values: { number: '18446744073709551557' },
    results: {
      verdict: 'Prime',
      factors: '18446744073709551557 (itself)',
      divisors: 2,
      before: '18446744073709551533',
      after: '18446744073709551629',
    },
  },
  {
    values: { number: '99999999999999999999' },
    results: {
      verdict: 'Not prime: it can be divided by 3',
      factors: '3^2 × 11 × 41 × 101 × 271 × 3541 × 9091 × 27961',
      divisors: 384,
      before: '99999999999999999989',
      after: '100000000000000000039',
    },
  },
]

export const invalid = [
  { values: { number: '' } },
  { values: { number: '2.5' } },
  { values: { number: 'seven' } },
  { values: { number: '1,5' } },
  { values: { number: '123456789012345678901' } },
]
