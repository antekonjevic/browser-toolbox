// MD5 (RFC 1321). Web Crypto leaves it out because it is broken as a
// signature hash; it is still everywhere as a checksum.

// Per-round shift amounts, and the constants floor(2^32 × |sin(i + 1)|).
const SHIFTS = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21]
const K = Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32))

const rotateLeft = (value, bits) => (value << bits) | (value >>> (32 - bits))

/** The 16-byte MD5 digest of a Uint8Array. */
export function md5(bytes) {
  // Padding: a 1 bit, zeros, then the length in bits as 64-bit little-endian.
  const length = Math.ceil((bytes.length + 9) / 64) * 64
  const padded = new Uint8Array(length)
  padded.set(bytes)
  padded[bytes.length] = 0x80
  const view = new DataView(padded.buffer)
  view.setUint32(length - 8, (bytes.length * 8) >>> 0, true)
  view.setUint32(length - 4, Math.floor(bytes.length / 2 ** 29), true)

  const state = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476]
  for (let offset = 0; offset < length; offset += 64) {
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
      const sum = (a + mix + K[i] + view.getUint32(offset + word * 4, true)) | 0
      a = d
      d = c
      c = b
      b = (b + rotateLeft(sum, SHIFTS[round * 4 + (i % 4)])) | 0
    }
    state[0] = (state[0] + a) | 0
    state[1] = (state[1] + b) | 0
    state[2] = (state[2] + c) | 0
    state[3] = (state[3] + d) | 0
  }

  const digest = new Uint8Array(16)
  state.forEach((word, i) => new DataView(digest.buffer).setUint32(i * 4, word, true))
  return digest
}
