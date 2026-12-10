// Adler-32 (RFC 1950): the checksum at the end of zlib data. Faster and weaker
// than CRC-32; it catches accidental changes, not deliberate ones.

const MODULUS = 65521
// As many bytes as can be added before the sums have to be reduced.
const RUN = 5552

/** The Adler-32 of a Uint8Array, as an unsigned 32-bit number. */
export function adler32(bytes) {
  let a = 1
  let b = 0
  for (let start = 0; start < bytes.length; start += RUN) {
    const end = Math.min(start + RUN, bytes.length)
    for (let i = start; i < end; i++) {
      a += bytes[i]
      b += a
    }
    a %= MODULUS
    b %= MODULUS
  }
  return ((b << 16) | a) >>> 0
}
