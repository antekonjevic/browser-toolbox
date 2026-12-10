// One-time passwords: HOTP (RFC 4226), counted, and TOTP (RFC 6238), timed.
import { decodeBase32 } from '#lib/binary/basen.js'
import { ToolError } from '#toolkit/tool-error.js'
import { hmac } from './hash.js'

/** The hashes a code can be made with, by the names an otpauth:// link uses. */
export const OTP_HASHES = { SHA1: 'SHA-1', SHA256: 'SHA-256', SHA512: 'SHA-512' }
export const OTP_DIGITS = [6, 7, 8]
/** Counters are written in 8 bytes; a JavaScript number is exact up to here. */
export const OTP_MOST_COUNTER = Number.MAX_SAFE_INTEGER

/**
 * The secret as bytes. Authenticator secrets are Base32; they are often shown
 * in groups, with spaces or dashes between them, and in lowercase.
 */
export function readSecret(text) {
  const clean = text.replace(/[\s-]+/g, '')
  if (clean === '') throw new ToolError('Enter the secret key.')
  let bytes
  try {
    bytes = decodeBase32(clean)
  } catch {
    throw new ToolError(
      'The secret is not valid Base32: it may hold only the letters A to Z and the digits 2 to 7.',
    )
  }
  if (bytes.length === 0) throw new ToolError('The secret is too short: it holds no whole byte.')
  return bytes
}

/** The code for one counter value: `digits` digits, with zeros in front when needed. */
export async function hotp(secret, counter, { digits = 6, hash = 'SHA1' } = {}) {
  if (!Number.isInteger(counter) || counter < 0 || counter > OTP_MOST_COUNTER) {
    throw new ToolError('The counter must be a whole number, 0 or more.')
  }
  const message = new Uint8Array(8)
  new DataView(message.buffer).setBigUint64(0, BigInt(counter))
  const mac = await hmac(OTP_HASHES[hash], secret, message)
  // The last four bits say where in the hash the code is taken from.
  const at = mac[mac.length - 1] & 15
  const number =
    ((mac[at] & 0x7f) * 2 ** 24 + (mac[at + 1] << 16) + (mac[at + 2] << 8) + mac[at + 3]) %
    10 ** digits
  return String(number).padStart(digits, '0')
}

/** Which period the moment `ms` falls in, and how many seconds of it are left. */
export function timeStep(ms, period = 30) {
  const seconds = Math.floor(ms / 1000)
  const counter = Math.floor(seconds / period)
  return { counter, left: period - (seconds - counter * period) }
}

/**
 * What an otpauth:// link (the text of an authenticator QR code) holds:
 * `{ type, secret, label, issuer, hash, digits, period, counter }`, each of the
 * last five only when the link says it.
 */
export function readOtpUri(text) {
  let url
  try {
    url = new URL(text.trim())
  } catch {
    throw new ToolError('This is not an otpauth:// link.')
  }
  const [, type, label = ''] = `${url.host}${url.pathname}`.match(/^\/*([^/]*)\/?(.*)$/)
  if (url.protocol !== 'otpauth:' || !['totp', 'hotp'].includes(type.toLowerCase())) {
    throw new ToolError('The link must start with otpauth://totp/ or otpauth://hotp/.')
  }
  const query = url.searchParams
  const secret = query.get('secret')
  if (!secret) throw new ToolError('The link has no secret in it.')
  const result = { type: type.toLowerCase(), secret, label: safeDecode(label) }
  if (query.has('issuer')) result.issuer = query.get('issuer')
  const hash = query.get('algorithm')?.toUpperCase().replace('-', '')
  if (hash !== undefined) {
    if (!(hash in OTP_HASHES)) {
      throw new ToolError(`The link asks for ${query.get('algorithm')}, which is not supported.`)
    }
    result.hash = hash
  }
  for (const [name, allowed] of [
    ['digits', (value) => OTP_DIGITS.includes(value)],
    ['period', (value) => value >= 1],
    ['counter', (value) => value >= 0],
  ]) {
    if (!query.has(name)) continue
    const value = Number(query.get(name))
    if (!Number.isSafeInteger(value) || !allowed(value)) {
      throw new ToolError(`The link has a ${name} of “${query.get(name)}”, which cannot be used.`)
    }
    result[name] = value
  }
  return result
}

function safeDecode(text) {
  try {
    return decodeURIComponent(text)
  } catch {
    return text
  }
}

// ---- What the two code generators share -------------------------------------------

export const OTP_SECRET_FIELD = {
  id: 'secret',
  type: 'text',
  label: 'Secret key',
  description: 'In Base32, as shown when you set up two-step login, or a whole otpauth:// link',
  default: '',
  required: true,
  wide: true,
}
export const OTP_DIGITS_FIELD = {
  id: 'digits',
  type: 'segmented',
  label: 'Digits',
  data: OTP_DIGITS.map((digits) => ({ value: String(digits), label: String(digits) })),
  default: '6',
}
export const OTP_HASH_FIELD = {
  id: 'hash',
  type: 'select',
  label: 'Hash',
  data: Object.entries(OTP_HASHES).map(([value, label]) => ({ value, label })),
  default: 'SHA1',
}

const OTHER = {
  totp: 'This link is for counter-based codes (HOTP): use the HOTP generator for it.',
  hotp: 'This link is for time-based codes (TOTP): use the TOTP generator for it.',
}

/**
 * The secret and the settings to make codes with: those of the form, or, when
 * an otpauth:// link was pasted in place of the secret, those the link states,
 * which then count over the form. `type` is "totp" or "hotp", the kind of
 * link that fits. `label` says whom a link is for.
 */
export function otpSetup(secretText, settings, type) {
  if (!/^\s*otpauth:/i.test(secretText)) {
    return { ...settings, secret: readSecret(secretText), label: '' }
  }
  const { type: kind, secret, label, issuer, ...stated } = readOtpUri(secretText)
  if (kind !== type) throw new ToolError(OTHER[type])
  // Most links name the issuer in the label too: "Issuer:account".
  const whom = issuer && !label.startsWith(`${issuer}:`) ? `${issuer}:${label}` : label
  return { ...settings, ...stated, secret: readSecret(secret), label: whom }
}

/** The settings in words, such as "6 digits, SHA-1", with whom a link is for. */
export const otpSettingsText = ({ digits, hash, label }, more) =>
  [`${digits} digits`, OTP_HASHES[hash], more].filter(Boolean).join(', ') +
  (label ? ` (from the link for ${label})` : '')
