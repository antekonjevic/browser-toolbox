// Random sources for generators. On the page,
// generators get cryptoRandom(); tests pass seededRandom(seed) for exact output.

/** Builds a random source from a function that fills a Uint8Array with random bytes. */
export function randomFromBytes(fill) {
  const source = {
    /** n random bytes. */
    bytes(n) {
      const bytes = new Uint8Array(n)
      fill(bytes)
      return bytes
    },
    /** A uniformly distributed integer in [0, max), without modulo bias. */
    int(max) {
      if (!Number.isInteger(max) || max < 1 || max > 2 ** 32) {
        throw new RangeError(`max must be an integer from 1 to 2^32, got ${max}`)
      }
      const limit = 2 ** 32 - (2 ** 32 % max)
      for (;;) {
        const value = new DataView(source.bytes(4).buffer).getUint32(0)
        if (value < limit) return value % max
      }
    },
  }
  return source
}

/** Cryptographically secure randomness from the browser (or Node's Web Crypto). */
export function cryptoRandom() {
  return randomFromBytes((bytes) => {
    // getRandomValues accepts at most 65,536 bytes per call.
    for (let i = 0; i < bytes.length; i += 65536) {
      crypto.getRandomValues(bytes.subarray(i, i + 65536))
    }
  })
}

/** Deterministic randomness for tests (SplitMix32). Never for real secrets. */
export function seededRandom(seed) {
  let state = seed >>> 0
  const next = () => {
    state = (state + 0x9e3779b9) >>> 0
    let z = state
    z = Math.imul(z ^ (z >>> 16), 0x21f0aaad)
    z = Math.imul(z ^ (z >>> 15), 0x735a2d97)
    return (z ^ (z >>> 15)) >>> 0
  }
  return randomFromBytes((bytes) => {
    for (let i = 0; i < bytes.length; i++) bytes[i] = next() & 0xff
  })
}
