// Hashes through Web Crypto, available in browsers and in Node.
import { bytesToBase64 } from '#lib/binary/base64.js'
import { ToolError } from '#toolkit/tool-error.js'

/** Hashes text (as UTF-8) with a Web Crypto algorithm such as "SHA-256". */
export async function digestText(algorithm, text) {
  const digest = await crypto.subtle.digest(algorithm, new TextEncoder().encode(text))
  return new Uint8Array(digest)
}

/** Lowercase hexadecimal, two digits per byte. */
export function toHex(bytes) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

/** The option every hash tool has: how the digest is written. */
export const HASH_FORMAT_FIELD = {
  id: 'format',
  type: 'segmented',
  label: 'Output format',
  data: [
    { value: 'hex', label: 'Hex' },
    { value: 'base64', label: 'Base64' },
  ],
  default: 'hex',
}

/** A digest as hexadecimal or Base64. */
export const formatDigest = (bytes, format) =>
  format === 'base64' ? bytesToBase64(bytes) : toHex(bytes)

/** A tool function that hashes text with a Web Crypto algorithm. */
export const hashTool =
  (algorithm) =>
  async (input, { format }) =>
    formatDigest(await digestText(algorithm, input), format)

export const HMAC_HASHES = ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512']

/** HMAC (RFC 2104) of `data` under `key`, both Uint8Arrays. */
export async function hmac(algorithm, key, data) {
  // Web Crypto refuses an empty key, although HMAC itself allows one.
  if (key.length === 0) throw new ToolError('Enter the secret key.')
  const imported = await crypto.subtle.importKey(
    'raw',
    key,
    { name: 'HMAC', hash: algorithm },
    false,
    ['sign'],
  )
  return new Uint8Array(await crypto.subtle.sign('HMAC', imported, data))
}
