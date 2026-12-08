// Base64 (RFC 4648 section 4) and base64url (section 5), for text as UTF-8.
import { ToolError } from '#toolkit/tool-error.js'

/** Encodes bytes. The URL-safe form uses - and _ and drops the = padding. */
export function bytesToBase64(bytes, { urlSafe = false } = {}) {
  let binary = ''
  // String.fromCharCode takes a limited number of arguments, so go in chunks.
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  }
  const base64 = btoa(binary)
  return urlSafe ? base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : base64
}

/**
 * Decodes standard or URL-safe Base64, with or without padding. Whitespace
 * (such as line breaks every 76 characters) is ignored.
 */
export function base64ToBytes(text) {
  const clean = text.replace(/\s+/g, '')
  if (!/^[A-Za-z0-9+/_-]*={0,2}$/.test(clean)) {
    throw new ToolError(
      'This is not valid Base64. It may only contain letters, digits, + / - _ and = at the end.',
    )
  }
  let standard = clean.replace(/-/g, '+').replace(/_/g, '/').replace(/=+$/, '')
  if (standard.length % 4 === 1) {
    throw new ToolError('This is not valid Base64. Its length shows that characters are missing.')
  }
  standard += '='.repeat((4 - (standard.length % 4)) % 4)
  return Uint8Array.from(atob(standard), (char) => char.charCodeAt(0))
}

/** Text → UTF-8 bytes → Base64. */
export function encodeText(text, options) {
  return bytesToBase64(new TextEncoder().encode(text), options)
}

/** Base64 → bytes → UTF-8 text. Bytes that are not valid UTF-8 are reported, not replaced. */
export function decodeText(base64) {
  const bytes = base64ToBytes(base64)
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    throw new ToolError('This decodes to binary data, not text: the bytes are not valid UTF-8.')
  }
}
