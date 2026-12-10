// Whole numbers of any size (BigInt): common divisors, primes, factors.

const abs = (value) => (value < 0n ? -value : value)

/** The greatest common divisor, never negative. gcd(0, n) is n. */
export function gcd(a, b) {
  let [x, y] = [abs(a), abs(b)]
  while (y !== 0n) [x, y] = [y, x % y]
  return x
}

/** The least common multiple, never negative. With a zero it is 0. */
export function lcm(a, b) {
  if (a === 0n || b === 0n) return 0n
  return abs(a * b) / gcd(a, b)
}

/** base to the power exponent, modulo `modulus`. */
function powerMod(base, exponent, modulus) {
  let result = 1n
  let square = base % modulus
  for (let left = exponent; left > 0n; left >>= 1n) {
    if (left & 1n) result = (result * square) % modulus
    square = (square * square) % modulus
  }
  return result
}

const SMALL_PRIMES = [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n, 41n]

/**
 * Whether a number is prime, by the Miller-Rabin test with the first thirteen
 * primes as witnesses. That is a proof, not a likelihood, for every number
 * below PROVEN (Sorenson and Webster, 2015).
 */
export const PROVEN = 3_317_044_064_679_887_385_961_981n

export function isPrime(number) {
  if (number < 2n) return false
  for (const prime of SMALL_PRIMES) {
    if (number === prime) return true
    if (number % prime === 0n) return false
  }
  // number - 1 is odd × 2^twos.
  let odd = number - 1n
  let twos = 0
  while (odd % 2n === 0n) {
    odd /= 2n
    twos += 1
  }
  return SMALL_PRIMES.every((witness) => {
    let power = powerMod(witness, odd, number)
    if (power === 1n || power === number - 1n) return true
    for (let round = 1; round < twos; round++) {
      power = (power * power) % number
      if (power === number - 1n) return true
    }
    return false
  })
}

/** The next prime above a number. */
export function nextPrime(number) {
  let candidate = number < 2n ? 2n : number + 1n
  while (!isPrime(candidate)) candidate += 1n
  return candidate
}

/** The last prime below a number, or null below 3. */
export function previousPrime(number) {
  let candidate = number - 1n
  while (candidate >= 2n && !isPrime(candidate)) candidate -= 1n
  return candidate >= 2n ? candidate : null
}

/**
 * One factor of an odd number that is not prime: Pollard's rho method in
 * Brent's form, which gathers many steps into one common-divisor test. A run
 * that ends on the number itself gives nothing and is tried again with the
 * next `turn`.
 */
function someFactor(number, turn) {
  const step = (value) => (value * value + turn) % number
  const BATCH = 128
  let [y, reach, product] = [2n, 1, 1n]
  let x, saved, found
  do {
    x = y
    for (let i = 0; i < reach; i++) y = step(y)
    let done = 0
    do {
      saved = y
      for (let i = 0; i < Math.min(BATCH, reach - done); i++) {
        y = step(y)
        product = (product * abs(x - y)) % number
      }
      found = gcd(product, number)
      done += BATCH
    } while (done < reach && found === 1n)
    reach *= 2
  } while (found === 1n)
  if (found === number) {
    // The batch stepped over the factor: walk it again one step at a time.
    do {
      saved = step(saved)
      found = gcd(abs(x - saved), number)
    } while (found === 1n)
  }
  return found
}

/** Splits a number that has no small factors into primes, adding them to `primes`. */
function split(number, primes) {
  if (number === 1n) return
  if (isPrime(number)) {
    primes.push(number)
    return
  }
  let factor = number
  for (let turn = 1n; factor === number; turn += 1n) factor = someFactor(number, turn)
  split(factor, primes)
  split(number / factor, primes)
}

/**
 * The prime factors of a number from 2 up, smallest first, each with how many
 * times it divides: 360 gives [[2n, 3], [3n, 2], [5n, 1]].
 */
export function factorize(number) {
  const primes = []
  let left = number
  // Small factors by trying each; what is left has none below 1,000.
  for (let trial = 2n; trial < 1000n && trial * trial <= left; trial += trial === 2n ? 1n : 2n) {
    while (left % trial === 0n) {
      primes.push(trial)
      left /= trial
    }
  }
  split(left, primes)
  primes.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
  const counted = []
  for (const prime of primes) {
    const last = counted.at(-1)
    if (last && last[0] === prime) last[1] += 1
    else counted.push([prime, 1])
  }
  return counted
}

/** How many divisors a number has, from its factors. */
export const divisorCount = (factors) =>
  factors.reduce((count, [, times]) => count * BigInt(times + 1), 1n)

/** Every divisor of a number, smallest first, from its factors. */
export function divisors(factors) {
  let found = [1n]
  for (const [prime, times] of factors) {
    const next = []
    let power = 1n
    for (let i = 0; i <= times; i++) {
      for (const divisor of found) next.push(divisor * power)
      power *= prime
    }
    found = next
  }
  return found.sort((a, b) => (a < b ? -1 : 1))
}

/** Factors as text: 2^3 × 3^2 × 5. */
export const factorText = (factors) =>
  factors.map(([prime, times]) => (times === 1 ? `${prime}` : `${prime}^${times}`)).join(' \u{d7} ')
