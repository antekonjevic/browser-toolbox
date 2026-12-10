// SHA-3 and its relatives (FIPS 202): the Keccak sponge. Web Crypto does not
// have them. A 64-bit lane is two 32-bit numbers here, low half first.

const ROUNDS = 24

// The round constants come from a shift register, and the rotations and the
// order of the lanes from a walk over the state (FIPS 202, sections 3.2.2 to 3.2.5).
const ROUND_LOW = new Uint32Array(ROUNDS)
const ROUND_HIGH = new Uint32Array(ROUNDS)
for (let round = 0, register = 1; round < ROUNDS; round++) {
  for (let j = 0; j < 7; j++) {
    register = ((register << 1) ^ ((register >> 7) * 0x71)) & 0xff
    if (register & 2) {
      const bit = (1 << j) - 1
      if (bit < 32) ROUND_LOW[round] ^= 1 << bit
      else ROUND_HIGH[round] ^= 1 << (bit - 32)
    }
  }
}
const WALK_LANE = new Uint8Array(24)
const WALK_TURN = new Uint8Array(24)
for (let t = 0, x = 1, y = 0; t < 24; t++) {
  ;[x, y] = [y, (2 * x + 3 * y) % 5]
  WALK_LANE[t] = x + 5 * y
  WALK_TURN[t] = (((t + 1) * (t + 2)) / 2) % 64
}

/** The Keccak-f[1600] permutation, on 25 lanes held as 50 numbers. */
function permute(s) {
  const column = new Uint32Array(10)
  for (let round = 0; round < ROUNDS; round++) {
    // Theta: every lane takes in the parity of two neighbouring columns.
    for (let x = 0; x < 10; x++) column[x] = s[x] ^ s[x + 10] ^ s[x + 20] ^ s[x + 30] ^ s[x + 40]
    for (let x = 0; x < 5; x++) {
      const before = ((x + 4) % 5) * 2
      const after = ((x + 1) % 5) * 2
      const low = column[before] ^ ((column[after] << 1) | (column[after + 1] >>> 31))
      const high = column[before + 1] ^ ((column[after + 1] << 1) | (column[after] >>> 31))
      for (let y = 0; y < 50; y += 10) {
        s[x * 2 + y] ^= low
        s[x * 2 + y + 1] ^= high
      }
    }
    // Rho and pi: each lane is turned and moves to the next place of the walk.
    let low = s[2]
    let high = s[3]
    for (let t = 0; t < 24; t++) {
      const lane = WALK_LANE[t] * 2
      const turn = WALK_TURN[t]
      const [a, b] = turn < 32 ? [low, high] : [high, low]
      // No lane is turned by a multiple of 32, so both shifts are real ones.
      const bits = turn % 32
      const turnedLow = (a << bits) | (b >>> (32 - bits))
      const turnedHigh = (b << bits) | (a >>> (32 - bits))
      low = s[lane]
      high = s[lane + 1]
      s[lane] = turnedLow
      s[lane + 1] = turnedHigh
    }
    // Chi: every lane is mixed with the two after it in its row.
    for (let y = 0; y < 50; y += 10) {
      for (let x = 0; x < 10; x++) column[x] = s[y + x]
      for (let x = 0; x < 10; x++) s[y + x] ^= ~column[(x + 2) % 10] & column[(x + 4) % 10]
    }
    // Iota.
    s[0] ^= ROUND_LOW[round]
    s[1] ^= ROUND_HIGH[round]
  }
}

/**
 * The sponge: `rate` bytes are taken in and given out at a time, `suffix` is
 * the byte that ends the message, and `size` is how many bytes come out.
 */
function sponge(bytes, rate, suffix, size) {
  const state = new Uint32Array(50)
  const mix = (at, byte) => {
    state[at >> 2] ^= byte << (8 * (at & 3))
  }
  let filled = 0
  for (const byte of bytes) {
    mix(filled++, byte)
    if (filled === rate) {
      permute(state)
      filled = 0
    }
  }
  mix(filled, suffix)
  mix(rate - 1, 0x80)
  const out = new Uint8Array(size)
  for (let done = 0; done < size; done++) {
    if (done % rate === 0) permute(state)
    const at = done % rate
    out[done] = (state[at >> 2] >>> (8 * (at & 3))) & 0xff
  }
  return out
}

/**
 * Every function of the family: its name, the bytes it takes in at a time,
 * the byte that ends a message, and the bytes of its digest. The two SHAKE
 * functions give as many bytes as are asked for (`size` is their usual length).
 * Keccak-256 is the function as it was before it became a standard, with
 * another ending byte: the hash Ethereum uses.
 */
export const SHA3_VARIANTS = {
  'sha3-224': { name: 'SHA3-224', rate: 144, suffix: 0x06, size: 28 },
  'sha3-256': { name: 'SHA3-256', rate: 136, suffix: 0x06, size: 32 },
  'sha3-384': { name: 'SHA3-384', rate: 104, suffix: 0x06, size: 48 },
  'sha3-512': { name: 'SHA3-512', rate: 72, suffix: 0x06, size: 64 },
  shake128: { name: 'SHAKE128', rate: 168, suffix: 0x1f, size: 32, anyLength: true },
  shake256: { name: 'SHAKE256', rate: 136, suffix: 0x1f, size: 64, anyLength: true },
  'keccak-256': { name: 'Keccak-256', rate: 136, suffix: 0x01, size: 32 },
}

/** The digest of a Uint8Array; `size` (bytes) only counts for the SHAKE functions. */
export function sha3(variant, bytes, size) {
  const { rate, suffix, size: usual, anyLength } = SHA3_VARIANTS[variant]
  return sponge(bytes, rate, suffix, anyLength ? (size ?? usual) : usual)
}
