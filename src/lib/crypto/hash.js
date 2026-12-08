// Hashes through Web Crypto, available in browsers and in Node.

/** Hashes text (as UTF-8) with a Web Crypto algorithm such as "SHA-256". */
export async function digestText(algorithm, text) {
  const digest = await crypto.subtle.digest(algorithm, new TextEncoder().encode(text))
  return new Uint8Array(digest)
}

/** Lowercase hexadecimal, two digits per byte. */
export function toHex(bytes) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}
