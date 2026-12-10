import { describe, expect, it } from 'vitest'
import {
  PROVEN,
  divisorCount,
  divisors,
  factorText,
  factorize,
  gcd,
  isPrime,
  lcm,
  nextPrime,
  previousPrime,
} from './integers.js'

describe('gcd and lcm', () => {
  it('finds the greatest common divisor', () => {
    expect(gcd(12n, 18n)).toBe(6n)
    expect(gcd(-12n, 18n)).toBe(6n)
    expect(gcd(17n, 5n)).toBe(1n)
    expect(gcd(0n, 9n)).toBe(9n)
    expect(gcd(9n, 0n)).toBe(9n)
    expect(gcd(0n, 0n)).toBe(0n)
    expect(gcd(2n ** 100n, 2n ** 60n * 3n)).toBe(2n ** 60n)
  })

  it('finds the least common multiple', () => {
    expect(lcm(4n, 6n)).toBe(12n)
    expect(lcm(-4n, 6n)).toBe(12n)
    expect(lcm(0n, 6n)).toBe(0n)
    expect(lcm(6n, 0n)).toBe(0n)
    expect(lcm(7n, 13n)).toBe(91n)
  })
})

describe('isPrime', () => {
  it('knows the primes below 100', () => {
    const primes = []
    for (let n = -3n; n < 100n; n++) if (isPrime(n)) primes.push(Number(n))
    expect(primes).toEqual([
      2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89,
      97,
    ])
  })

  it.each([
    [7919n, true],
    [7917n, false],
    [1_000_000_007n, true],
    [1_000_000_007n * 998_244_353n, false],
    [2n ** 61n - 1n, true],
    [2n ** 61n + 1n, false],
    // Carmichael numbers and strong pseudoprimes to small bases.
    [561n, false],
    [41041n, false],
    [3_215_031_751n, false],
    [3_825_123_056_546_413_051n, false],
    [318_665_857_834_031_151_167_461n, false],
    [2n ** 89n - 1n, true],
    [1849n, false],
    [43n * 43n * 43n, false],
  ])('%d: %s', (number, prime) => {
    expect(isPrime(number)).toBe(prime)
  })

  it('says up to where its answer is a proof', () => {
    expect(String(PROVEN)).toHaveLength(25)
  })
})

describe('neighbouring primes', () => {
  it('finds the next one', () => {
    expect(nextPrime(-5n)).toBe(2n)
    expect(nextPrime(1n)).toBe(2n)
    expect(nextPrime(2n)).toBe(3n)
    expect(nextPrime(13n)).toBe(17n)
    expect(nextPrime(10n ** 12n)).toBe(10n ** 12n + 39n)
  })

  it('finds the one before', () => {
    expect(previousPrime(2n)).toBeNull()
    expect(previousPrime(-7n)).toBeNull()
    expect(previousPrime(3n)).toBe(2n)
    expect(previousPrime(100n)).toBe(97n)
    expect(previousPrime(10n ** 12n)).toBe(10n ** 12n - 11n)
  })
})

describe('factorize', () => {
  it.each([
    [2n, [[2n, 1]]],
    [97n, [[97n, 1]]],
    [
      360n,
      [
        [2n, 3],
        [3n, 2],
        [5n, 1],
      ],
    ],
    [1024n, [[2n, 10]]],
    [
      1001n,
      [
        [7n, 1],
        [11n, 1],
        [13n, 1],
      ],
    ],
    [994009n, [[997n, 2]]],
    [1_018_081n, [[1009n, 2]]],
    [1009n ** 3n, [[1009n, 3]]],
    [
      1_000_000_007n * 998_244_353n,
      [
        [998_244_353n, 1],
        [1_000_000_007n, 1],
      ],
    ],
    [
      2n * 3n * 1_000_003n * 1_000_033n * 1_000_037n,
      [
        [2n, 1],
        [3n, 1],
        [1_000_003n, 1],
        [1_000_033n, 1],
        [1_000_037n, 1],
      ],
    ],
    [
      10n ** 18n,
      [
        [2n, 18],
        [5n, 18],
      ],
    ],
    [2n ** 61n - 1n, [[2n ** 61n - 1n, 1]]],
  ])('splits %d', (number, factors) => {
    expect(factorize(number)).toEqual(factors)
  })

  it('gives back the number when its factors are multiplied', () => {
    for (let number = 2n; number < 3000n; number++) {
      const product = factorize(number).reduce(
        (all, [prime, times]) => all * prime ** BigInt(times),
        1n,
      )
      expect(product).toBe(number)
    }
    for (const number of [
      1009n * 1013n,
      1009n * 1009n * 1013n,
      999_983n * 1_000_003n,
      4_294_967_297n,
      1_000_003n ** 2n,
      10_007n ** 4n,
    ]) {
      const factors = factorize(number)
      expect(factors.every(([prime]) => isPrime(prime))).toBe(true)
      expect(factors.reduce((all, [prime, times]) => all * prime ** BigInt(times), 1n)).toBe(number)
    }
  })
})

describe('divisors', () => {
  it('counts and lists them', () => {
    const factors = factorize(360n)
    expect(divisorCount(factors)).toBe(24n)
    expect(divisors(factors)).toHaveLength(24)
    expect(divisors(factorize(12n))).toEqual([1n, 2n, 3n, 4n, 6n, 12n])
    expect(divisors(factorize(97n))).toEqual([1n, 97n])
    expect(divisors([])).toEqual([1n])
    expect(divisorCount([])).toBe(1n)
  })

  it('writes factors as text', () => {
    expect(factorText(factorize(360n))).toBe('2^3 \u{d7} 3^2 \u{d7} 5')
    expect(factorText(factorize(97n))).toBe('97')
  })
})
