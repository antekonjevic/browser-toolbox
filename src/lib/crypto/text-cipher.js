// Text encrypted with a password: AES-256-GCM, with a key made from the
// password by PBKDF2. The message carries all that is needed to read it again
// except the password, as Base64 of these bytes:
//
//   1   the version of this format (1)
//   4   the PBKDF2 iterations, most significant byte first
//   16  the salt for PBKDF2-HMAC-SHA-256
//   12  the nonce for AES-GCM
//   …   the encrypted text (UTF-8), then the 16 bytes of the GCM tag
//
// The first five bytes are also given to AES-GCM as additional data, so that
// a message whose header was changed is refused like any other changed message.
import { base64ToBytes, bytesToBase64 } from '#lib/binary/base64.js'
import { utf8 } from '#lib/binary/bytes.js'
import { ToolError } from '#toolkit/tool-error.js'

const VERSION = 1
const HEADER = 5
const SALT = 16
const NONCE = 12
const TAG = 16
/** How often the password is hashed for a new message. */
export const CIPHER_ITERATIONS = 600_000
/** The most a message may ask for: a made-up message cannot keep the page busy for hours. */
export const CIPHER_MOST_ITERATIONS = 10_000_000

async function deriveKey(password, salt, iterations, use) {
  const material = await crypto.subtle.importKey('raw', utf8(password), 'PBKDF2', false, [
    'deriveKey',
  ])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    [use],
  )
}

function checkPassword(password) {
  if (password === '') throw new ToolError('Enter a password.')
}

/** Encrypts text. `random` gives the salt and the nonce, new for every message. */
export async function encryptText(text, password, random, iterations = CIPHER_ITERATIONS) {
  checkPassword(password)
  const header = new Uint8Array(HEADER)
  header[0] = VERSION
  new DataView(header.buffer).setUint32(1, iterations)
  const salt = random.bytes(SALT)
  const nonce = random.bytes(NONCE)
  const key = await deriveKey(password, salt, iterations, 'encrypt')
  const sealed = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: nonce, additionalData: header },
    key,
    utf8(text),
  )
  const message = new Uint8Array(HEADER + SALT + NONCE + sealed.byteLength)
  message.set(header)
  message.set(salt, HEADER)
  message.set(nonce, HEADER + SALT)
  message.set(new Uint8Array(sealed), HEADER + SALT + NONCE)
  return bytesToBase64(message)
}

/** Reads a message made by `encryptText`. */
export async function decryptText(message, password) {
  let bytes
  try {
    bytes = base64ToBytes(message)
  } catch {
    throw new ToolError(
      'This is not a message from the Encrypt text tool: it is not Base64. Paste all of it, without anything around it.',
    )
  }
  if (bytes.length < HEADER + SALT + NONCE + TAG) {
    throw new ToolError(
      'This is not a message from the Encrypt text tool, or its end is missing: it is too short.',
    )
  }
  if (bytes[0] !== VERSION) {
    throw new ToolError(
      `This is not a message from the Encrypt text tool: it starts with format number ${bytes[0]}, and only format 1 exists.`,
    )
  }
  const iterations = new DataView(bytes.buffer).getUint32(1)
  if (iterations < 1 || iterations > CIPHER_MOST_ITERATIONS) {
    const asked = iterations.toLocaleString('en-US')
    const most = CIPHER_MOST_ITERATIONS.toLocaleString('en-US')
    throw new ToolError(
      `The message asks for ${asked} rounds of key making; this page does from 1 to ${most}.`,
    )
  }
  checkPassword(password)
  const header = bytes.subarray(0, HEADER)
  const salt = bytes.subarray(HEADER, HEADER + SALT)
  const nonce = bytes.subarray(HEADER + SALT, HEADER + SALT + NONCE)
  const key = await deriveKey(password, salt, iterations, 'decrypt')
  let plain
  try {
    plain = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: nonce, additionalData: header },
      key,
      bytes.subarray(HEADER + SALT + NONCE),
    )
  } catch {
    // AES-GCM does not say which of the two it is.
    throw new ToolError(
      'This did not decrypt: the password is wrong, or the message was changed or cut short.',
    )
  }
  return new TextDecoder().decode(plain)
}
