// Checksums that are not cryptographic hashes: they catch accidental changes.

// CRC-32 as used by zip, gzip and PNG (polynomial 0xEDB88320, reflected).
const TABLE = new Uint32Array(256)
for (let n = 0; n < 256; n++) {
  let value = n
  for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1
  TABLE[n] = value
}

/** The CRC-32 of a Uint8Array, as an unsigned 32-bit number. */
export function crc32(bytes) {
  let crc = 0xffffffff
  for (const byte of bytes) crc = TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}
