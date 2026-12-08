// Text as UTF-8 bytes, written as hex, binary, octal or decimal numbers.
import { ToolError } from '#toolkit/tool-error.js'

// How many digits one byte takes in each base, padded.
const WIDTH = { 2: 8, 8: 3, 10: 0, 16: 2 }
const NAMES = { 2: 'binary', 8: 'octal', 10: 'decimal', 16: 'hex' }
const PREFIX = { 2: /^0b/i, 8: /^0o/i, 16: /^0x/i }

export const utf8 = (text) => new TextEncoder().encode(text)

/** UTF-8 bytes to text. Bytes that are not valid UTF-8 are reported, not replaced. */
export function decodeUtf8(bytes) {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    throw new ToolError('These bytes are not valid UTF-8 text.')
  }
}

/** Writes each byte in `base`, padded to a fixed width, joined by `separator`. */
export function formatBytes(bytes, base, { separator = ' ', uppercase = false } = {}) {
  const parts = Array.from(bytes, (byte) => byte.toString(base).padStart(WIDTH[base], '0'))
  const text = parts.join(separator)
  return uppercase ? text.toUpperCase() : text
}

/**
 * Reads bytes written in `base`. Bytes may be separated by spaces, commas or
 * line breaks; hex, binary and octal may also run together without them.
 * Prefixes such as 0x, \x and % are ignored.
 */
export function parseBytes(text, base) {
  const name = NAMES[base]
  // \x48\x69 and %48%69 are hex bytes with a prefix each.
  const spaced = base === 16 ? text.replace(/\\x|%/gi, ' ') : text
  const tokens = spaced
    .trim()
    .split(/[\s,;:]+/)
    .filter(Boolean)
    .map((token) => token.replace(PREFIX[base] ?? /^$/, ''))
  const runTogether = tokens.length === 1 && WIDTH[base] > 0
  const pieces = runTogether ? tokens[0].match(new RegExp(`.{1,${WIDTH[base]}}`, 'g')) : tokens
  if (runTogether && tokens[0].length % WIDTH[base] !== 0) {
    throw new ToolError(
      `Each ${name} byte has ${WIDTH[base]} digits; this input has ${tokens[0].length}. Separate the bytes with spaces if they are shorter.`,
    )
  }
  return Uint8Array.from(pieces, (piece) => {
    const digits = new RegExp(`^[${'0123456789abcdef'.slice(0, base)}]+$`, 'i')
    const value = digits.test(piece) ? parseInt(piece, base) : NaN
    if (!(value <= 255)) throw new ToolError(`“${piece}” is not a ${name} byte (0 to 255).`)
    return value
  })
}

/** Unicode code points of the text, as decimal numbers. */
export const codePoints = (text) => Array.from(text, (char) => char.codePointAt(0))

/** Text from decimal code points separated by spaces or commas. */
export function fromCodePoints(text) {
  const tokens = text
    .trim()
    .split(/[\s,;]+/)
    .filter(Boolean)
  return tokens
    .map((token) => {
      const value = /^\d+$/.test(token) ? Number(token) : NaN
      if (!(value <= 0x10ffff)) {
        throw new ToolError(`“${token}” is not a character code (0 to 1114111).`)
      }
      return String.fromCodePoint(value)
    })
    .join('')
}

const hexByte = (byte) => `0x${byte.toString(16).padStart(2, '0')}`

/**
 * Checks bytes against UTF-8 (RFC 3629). Returns `{ characters }` when valid,
 * or `{ index, problem }` for the first byte that breaks the rules.
 */
export function validateUtf8(bytes) {
  let characters = 0
  for (let i = 0; i < bytes.length; characters++) {
    const lead = bytes[i]
    let length
    let low = 0x80
    let high = 0xbf
    if (lead < 0x80) length = 1
    else if (lead >= 0xc2 && lead <= 0xdf) length = 2
    else if (lead >= 0xe0 && lead <= 0xef) {
      length = 3
      if (lead === 0xe0) low = 0xa0 // shorter forms must be used
      if (lead === 0xed) high = 0x9f // U+D800 to U+DFFF are reserved for UTF-16
    } else if (lead >= 0xf0 && lead <= 0xf4) {
      length = 4
      if (lead === 0xf0) low = 0x90
      if (lead === 0xf4) high = 0x8f // nothing above U+10FFFF
    } else if (lead >= 0x80 && lead <= 0xbf) {
      return { index: i, problem: `${hexByte(lead)} continues a character that never started` }
    } else {
      return { index: i, problem: `${hexByte(lead)} never appears in UTF-8` }
    }
    for (let k = 1; k < length; k++) {
      const next = bytes[i + k]
      if (next === undefined) {
        return {
          index: i + k,
          problem: `the character that starts with ${hexByte(lead)} is cut off`,
        }
      }
      const min = k === 1 ? low : 0x80
      const max = k === 1 ? high : 0xbf
      if (next < min || next > max) {
        return {
          index: i + k,
          problem: `${hexByte(next)} cannot follow in the character that starts with ${hexByte(lead)}`,
        }
      }
    }
    i += length
  }
  return { characters }
}

/** Bytes from what the user typed: UTF-8 text, or hex digits when `format` is "hex". */
export const readBytes = (input, format) => (format === 'hex' ? parseBytes(input, 16) : utf8(input))

/** Bytes shown as UTF-8 text, or as hex when `format` is "hex". */
export const showBytes = (bytes, format) =>
  format === 'hex' ? formatBytes(bytes, 16) : decodeUtf8(bytes)
