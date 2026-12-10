// Hashes that take their input a piece at a time, so that a file larger than
// the memory can be hashed. Web Crypto wants everything at once.

const PRIMES = []
for (let candidate = 2; PRIMES.length < 80; candidate++) {
  if (PRIMES.every((prime) => candidate % prime !== 0)) PRIMES.push(candidate)
}

/** The whole part of the `degree`th root of a BigInt. */
function root(value, degree) {
  let low = 0n
  let high = 1n << BigInt(Math.ceil(value.toString(2).length / degree) + 1)
  while (high - low > 1n) {
    const middle = (low + high) / 2n
    if (middle ** BigInt(degree) <= value) low = middle
    else high = middle
  }
  return low
}

// The SHA-2 constants are the first 64 bits after the point of the square
// roots (the starting state) and the cube roots (the round constants) of the
// first primes. SHA-256 uses the top half of each.
const fraction = (prime, degree) =>
  root(BigInt(prime) << BigInt(64 * degree), degree) & (2n ** 64n - 1n)
const halves = (values) => [
  Int32Array.from(values, (value) => Number(BigInt.asIntN(32, value >> 32n))),
  Int32Array.from(values, (value) => Number(BigInt.asIntN(32, value))),
]
const [START_HIGH, START_LOW] = halves(PRIMES.slice(0, 8).map((prime) => fraction(prime, 2)))
const [ROUND_HIGH, ROUND_LOW] = halves(PRIMES.map((prime) => fraction(prime, 3)))

const left = (value, bits) => (value << bits) | (value >>> (32 - bits))
const right = (value, bits) => (value >>> bits) | (value << (32 - bits))

/**
 * What the block hashes share: bytes are gathered into blocks of `size`
 * bytes for `compress(view, offset)`; at the end comes a 1 bit, zeros, and
 * the length in bits in the last `lengthSize` bytes.
 */
function blockHasher({ size, lengthSize, littleEndian, compress, result }) {
  const buffer = new Uint8Array(size)
  const view = new DataView(buffer.buffer)
  let filled = 0
  let total = 0
  const hasher = {
    update(bytes) {
      total += bytes.length
      let at = 0
      if (filled > 0) {
        const take = Math.min(size - filled, bytes.length)
        buffer.set(bytes.subarray(0, take), filled)
        filled += take
        at = take
        if (filled < size) return hasher
        compress(view, 0)
        filled = 0
      }
      const whole = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
      for (; at + size <= bytes.length; at += size) compress(whole, at)
      buffer.set(bytes.subarray(at))
      filled = bytes.length - at
      return hasher
    },
    digest() {
      buffer.fill(0, filled)
      buffer[filled] = 0x80
      if (filled + 1 + lengthSize > size) {
        compress(view, 0)
        buffer.fill(0)
      }
      // The length in bits, as two 32-bit halves: files stay far below 2^53 bytes.
      const high = Math.floor(total / 2 ** 29)
      const low = (total * 8) >>> 0
      view.setUint32(littleEndian ? size - 8 : size - 4, low, littleEndian)
      view.setUint32(littleEndian ? size - 4 : size - 8, high, littleEndian)
      compress(view, 0)
      return result()
    },
  }
  return hasher
}

function wordsToBytes(words, littleEndian) {
  const bytes = new Uint8Array(words.length * 4)
  const view = new DataView(bytes.buffer)
  words.forEach((word, i) => view.setInt32(i * 4, word, littleEndian))
  return bytes
}

// MD5's shifts by round, and its constants floor(2^32 × |sin(i + 1)|).
const MD5_SHIFTS = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21]
const MD5_K = Int32Array.from({ length: 64 }, (_, i) =>
  Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32),
)

/** MD5 (RFC 1321), a piece at a time. */
export function md5Hasher() {
  const state = Int32Array.of(0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476)
  const compress = (view, offset) => {
    let [a, b, c, d] = state
    for (let i = 0; i < 64; i++) {
      const round = i >> 4
      let mix
      let word
      if (round === 0) {
        mix = (b & c) | (~b & d)
        word = i
      } else if (round === 1) {
        mix = (d & b) | (~d & c)
        word = (5 * i + 1) % 16
      } else if (round === 2) {
        mix = b ^ c ^ d
        word = (3 * i + 5) % 16
      } else {
        mix = c ^ (b | ~d)
        word = (7 * i) % 16
      }
      const sum = (a + mix + MD5_K[i] + view.getInt32(offset + word * 4, true)) | 0
      a = d
      d = c
      c = b
      b = (b + left(sum, MD5_SHIFTS[round * 4 + (i % 4)])) | 0
    }
    state[0] += a
    state[1] += b
    state[2] += c
    state[3] += d
  }
  return blockHasher({
    size: 64,
    lengthSize: 8,
    littleEndian: true,
    compress,
    result: () => wordsToBytes(state, true),
  })
}

/** SHA-1 (FIPS 180-4), a piece at a time. */
export function sha1Hasher() {
  const state = Int32Array.of(0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476, 0xc3d2e1f0)
  const w = new Int32Array(80)
  const compress = (view, offset) => {
    for (let i = 0; i < 16; i++) w[i] = view.getInt32(offset + i * 4)
    for (let i = 16; i < 80; i++) w[i] = left(w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16], 1)
    let [a, b, c, d, e] = state
    for (let i = 0; i < 80; i++) {
      let mix
      let k
      if (i < 20) {
        mix = (b & c) | (~b & d)
        k = 0x5a827999
      } else if (i < 40) {
        mix = b ^ c ^ d
        k = 0x6ed9eba1
      } else if (i < 60) {
        mix = (b & c) | (b & d) | (c & d)
        k = 0x8f1bbcdc
      } else {
        mix = b ^ c ^ d
        k = 0xca62c1d6
      }
      const next = (left(a, 5) + mix + e + k + w[i]) | 0
      e = d
      d = c
      c = left(b, 30)
      b = a
      a = next
    }
    state[0] += a
    state[1] += b
    state[2] += c
    state[3] += d
    state[4] += e
  }
  return blockHasher({
    size: 64,
    lengthSize: 8,
    littleEndian: false,
    compress,
    result: () => wordsToBytes(state, false),
  })
}

/** SHA-256 (FIPS 180-4), a piece at a time. */
export function sha256Hasher() {
  const state = Int32Array.from(START_HIGH)
  const w = new Int32Array(64)
  const compress = (view, offset) => {
    for (let i = 0; i < 16; i++) w[i] = view.getInt32(offset + i * 4)
    for (let i = 16; i < 64; i++) {
      const s0 = right(w[i - 15], 7) ^ right(w[i - 15], 18) ^ (w[i - 15] >>> 3)
      const s1 = right(w[i - 2], 17) ^ right(w[i - 2], 19) ^ (w[i - 2] >>> 10)
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0
    }
    let [a, b, c, d, e, f, g, h] = state
    for (let i = 0; i < 64; i++) {
      const s1 = right(e, 6) ^ right(e, 11) ^ right(e, 25)
      const t1 = (h + s1 + ((e & f) ^ (~e & g)) + ROUND_HIGH[i] + w[i]) | 0
      const s0 = right(a, 2) ^ right(a, 13) ^ right(a, 22)
      const t2 = (s0 + ((a & b) ^ (a & c) ^ (b & c))) | 0
      h = g
      g = f
      f = e
      e = (d + t1) | 0
      d = c
      c = b
      b = a
      a = (t1 + t2) | 0
    }
    state[0] += a
    state[1] += b
    state[2] += c
    state[3] += d
    state[4] += e
    state[5] += f
    state[6] += g
    state[7] += h
  }
  return blockHasher({
    size: 64,
    lengthSize: 8,
    littleEndian: false,
    compress,
    result: () => wordsToBytes(state, false),
  })
}

/**
 * SHA-512 (FIPS 180-4), a piece at a time. Its 64-bit words are two 32-bit
 * numbers each, high half first: sums carry from the low half by hand.
 */
export function sha512Hasher() {
  const high = Int32Array.from(START_HIGH)
  const low = Int32Array.from(START_LOW)
  const wh = new Int32Array(80)
  const wl = new Int32Array(80)
  const compress = (view, offset) => {
    for (let i = 0; i < 16; i++) {
      wh[i] = view.getInt32(offset + i * 8)
      wl[i] = view.getInt32(offset + i * 8 + 4)
    }
    for (let i = 16; i < 80; i++) {
      // s0 = turn 1, turn 8, shift 7 of w[i-15]; s1 = turn 19, turn 61, shift 6 of w[i-2].
      const ah = wh[i - 15]
      const al = wl[i - 15]
      const s0h = ((ah >>> 1) | (al << 31)) ^ ((ah >>> 8) | (al << 24)) ^ (ah >>> 7)
      const s0l = ((al >>> 1) | (ah << 31)) ^ ((al >>> 8) | (ah << 24)) ^ ((al >>> 7) | (ah << 25))
      const bh = wh[i - 2]
      const bl = wl[i - 2]
      const s1h = ((bh >>> 19) | (bl << 13)) ^ ((bl >>> 29) | (bh << 3)) ^ (bh >>> 6)
      const s1l = ((bl >>> 19) | (bh << 13)) ^ ((bh >>> 29) | (bl << 3)) ^ ((bl >>> 6) | (bh << 26))
      const sum = (wl[i - 16] >>> 0) + (s0l >>> 0) + (wl[i - 7] >>> 0) + (s1l >>> 0)
      wl[i] = sum | 0
      wh[i] = (wh[i - 16] + s0h + wh[i - 7] + s1h + Math.floor(sum / 2 ** 32)) | 0
    }
    let [ah, bh, ch, dh, eh, fh, gh, hh] = high
    let [al, bl, cl, dl, el, fl, gl, hl] = low
    for (let i = 0; i < 80; i++) {
      // S1 = turn 14, 18, 41 of e; S0 = turn 28, 34, 39 of a.
      const s1h =
        ((eh >>> 14) | (el << 18)) ^ ((eh >>> 18) | (el << 14)) ^ ((el >>> 9) | (eh << 23))
      const s1l =
        ((el >>> 14) | (eh << 18)) ^ ((el >>> 18) | (eh << 14)) ^ ((eh >>> 9) | (el << 23))
      const chh = (eh & fh) ^ (~eh & gh)
      const chl = (el & fl) ^ (~el & gl)
      const t1 = (hl >>> 0) + (s1l >>> 0) + (chl >>> 0) + (ROUND_LOW[i] >>> 0) + (wl[i] >>> 0)
      const t1l = t1 | 0
      const t1h = (hh + s1h + chh + ROUND_HIGH[i] + wh[i] + Math.floor(t1 / 2 ** 32)) | 0
      const s0h = ((ah >>> 28) | (al << 4)) ^ ((al >>> 2) | (ah << 30)) ^ ((al >>> 7) | (ah << 25))
      const s0l = ((al >>> 28) | (ah << 4)) ^ ((ah >>> 2) | (al << 30)) ^ ((ah >>> 7) | (al << 25))
      const majh = (ah & bh) ^ (ah & ch) ^ (bh & ch)
      const majl = (al & bl) ^ (al & cl) ^ (bl & cl)
      const t2 = (s0l >>> 0) + (majl >>> 0)
      const t2h = (s0h + majh + Math.floor(t2 / 2 ** 32)) | 0
      hh = gh
      hl = gl
      gh = fh
      gl = fl
      fh = eh
      fl = el
      const e = (dl >>> 0) + (t1l >>> 0)
      el = e | 0
      eh = (dh + t1h + Math.floor(e / 2 ** 32)) | 0
      dh = ch
      dl = cl
      ch = bh
      cl = bl
      bh = ah
      bl = al
      const a = (t1l >>> 0) + (t2 >>> 0)
      al = a | 0
      ah = (t1h + t2h + Math.floor(a / 2 ** 32)) | 0
    }
    const add = (i, h, l) => {
      const sum = (low[i] >>> 0) + (l >>> 0)
      low[i] = sum | 0
      high[i] = (high[i] + h + Math.floor(sum / 2 ** 32)) | 0
    }
    add(0, ah, al)
    add(1, bh, bl)
    add(2, ch, cl)
    add(3, dh, dl)
    add(4, eh, el)
    add(5, fh, fl)
    add(6, gh, gl)
    add(7, hh, hl)
  }
  return blockHasher({
    size: 128,
    lengthSize: 16,
    littleEndian: false,
    compress,
    result: () => wordsToBytes(Array.from(high, (word, i) => [word, low[i]]).flat(), false),
  })
}

// CRC-32 as zip, gzip and PNG use it (polynomial 0xEDB88320, reflected).
const CRC_TABLE = new Int32Array(256)
for (let n = 0; n < 256; n++) {
  let value = n
  for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1
  CRC_TABLE[n] = value
}

/** CRC-32, a piece at a time: four bytes, the most significant first. */
export function crc32Hasher() {
  let crc = -1
  const hasher = {
    update(bytes) {
      for (let i = 0; i < bytes.length; i++) crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8)
      return hasher
    },
    digest: () => wordsToBytes([~crc], false),
  }
  return hasher
}

/** The hashes a file can be put through, by the names people know them by. */
export const STREAM_HASHES = [
  { id: 'md5', name: 'MD5', start: md5Hasher },
  { id: 'sha1', name: 'SHA-1', start: sha1Hasher },
  { id: 'sha256', name: 'SHA-256', start: sha256Hasher },
  { id: 'sha512', name: 'SHA-512', start: sha512Hasher },
  { id: 'crc32', name: 'CRC-32', start: crc32Hasher },
]
