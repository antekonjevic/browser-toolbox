// UUIDs as defined in RFC 9562.

function format(bytes) {
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

function setVersionAndVariant(bytes, version) {
  bytes[6] = (bytes[6] & 0x0f) | (version << 4)
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  return bytes
}

/** Version 4: 122 random bits. */
export function uuidV4(random) {
  return format(setVersionAndVariant(random.bytes(16), 4))
}

/** Version 7: a 48-bit Unix timestamp in milliseconds, then 74 random bits. */
export function uuidV7(random, now) {
  const bytes = random.bytes(16)
  let ms = BigInt(now.getTime())
  for (let i = 5; i >= 0; i--) {
    bytes[i] = Number(ms & 0xffn)
    ms >>= 8n
  }
  return format(setVersionAndVariant(bytes, 7))
}
