// Binary-to-text encodings beyond Base64: Base32 (RFC 4648), Base45
// (RFC 9285), Base58 and Base62, Ascii85 and Z85, and Base92.
import { ToolError } from '#toolkit/tool-error.js'

const invalidChar = (name, char) => new ToolError(`“${char}” is not a ${name} character.`)

// ---- Base32 (RFC 4648, section 6) -------------------------------------------

const BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'

export function encodeBase32(bytes, { padding = true } = {}) {
  let bits = 0
  let value = 0
  let output = ''
  for (const byte of bytes) {
    value = (value << 8) | byte
    bits += 8
    while (bits >= 5) {
      output += BASE32[(value >>> (bits - 5)) & 31]
      bits -= 5
    }
  }
  if (bits > 0) output += BASE32[(value << (5 - bits)) & 31]
  return padding ? output.padEnd(Math.ceil(output.length / 8) * 8, '=') : output
}

/** Accepts lowercase, missing padding and whitespace. */
export function decodeBase32(text) {
  const clean = text.replace(/\s+/g, '').replace(/=+$/, '').toUpperCase()
  if ([1, 3, 6].includes(clean.length % 8)) {
    throw new ToolError('This is not valid Base32: its length shows that characters are missing.')
  }
  const bytes = []
  let bits = 0
  let value = 0
  for (const char of clean) {
    const digit = BASE32.indexOf(char)
    if (digit < 0) throw invalidChar('Base32', char)
    value = ((value << 5) | digit) & 0xfff
    bits += 5
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255)
      bits -= 8
    }
  }
  return Uint8Array.from(bytes)
}

// ---- Base45 (RFC 9285) ------------------------------------------------------

const BASE45 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:'

export function encodeBase45(bytes) {
  let output = ''
  for (let i = 0; i < bytes.length; i += 2) {
    if (i + 1 < bytes.length) {
      const n = bytes[i] * 256 + bytes[i + 1]
      output += BASE45[n % 45] + BASE45[Math.floor(n / 45) % 45] + BASE45[Math.floor(n / 2025)]
    } else {
      output += BASE45[bytes[i] % 45] + BASE45[Math.floor(bytes[i] / 45)]
    }
  }
  return output
}

export function decodeBase45(text) {
  // Spaces are part of the alphabet, so only line breaks are ignored.
  const clean = text.replace(/[\r\n]+/g, '')
  if (clean.length % 3 === 1) {
    throw new ToolError('This is not valid Base45: its length shows that characters are missing.')
  }
  const digits = Array.from(clean, (char) => {
    const digit = BASE45.indexOf(char)
    if (digit < 0) throw invalidChar('Base45', char)
    return digit
  })
  const bytes = []
  for (let i = 0; i < digits.length; i += 3) {
    const [c, d, e = 0] = digits.slice(i, i + 3)
    const n = c + d * 45 + e * 2025
    if (i + 2 < digits.length) {
      if (n > 0xffff) throw new ToolError('This is not valid Base45: a group is too large.')
      bytes.push(n >> 8, n & 255)
    } else {
      if (n > 0xff) throw new ToolError('This is not valid Base45: the last group is too large.')
      bytes.push(n)
    }
  }
  return Uint8Array.from(bytes)
}

// ---- Base58 and Base62 (big-number conversion, as in the base-x library) ----

export const BASE58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
export const BASE62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'

// Converting between bases this way takes time that grows with the square of
// the length, so long input would freeze the page. These encodings are meant
// for short data such as keys and IDs.
export const BASE_X_LIMIT = 10_000

function checkLength(length, unit, alphabet) {
  if (length > BASE_X_LIMIT) {
    throw new ToolError(
      `Base${alphabet.length} is meant for short data such as keys and IDs; this tool takes up to ${BASE_X_LIMIT.toLocaleString('en-US')} ${unit}, and this is ${length.toLocaleString('en-US')}.`,
    )
  }
}

/** Each leading zero byte becomes the alphabet's first character. */
export function encodeBaseX(bytes, alphabet) {
  checkLength(bytes.length, 'bytes', alphabet)
  const base = alphabet.length
  let zeros = 0
  while (zeros < bytes.length && bytes[zeros] === 0) zeros++
  const digits = []
  for (let i = zeros; i < bytes.length; i++) {
    let carry = bytes[i]
    for (let j = 0; j < digits.length; j++) {
      carry += digits[j] << 8
      digits[j] = carry % base
      carry = Math.floor(carry / base)
    }
    while (carry > 0) {
      digits.push(carry % base)
      carry = Math.floor(carry / base)
    }
  }
  return (
    alphabet[0].repeat(zeros) +
    digits
      .reverse()
      .map((d) => alphabet[d])
      .join('')
  )
}

export function decodeBaseX(text, alphabet, name) {
  const clean = text.trim()
  checkLength(clean.length, 'characters', alphabet)
  const base = alphabet.length
  let zeros = 0
  while (zeros < clean.length && clean[zeros] === alphabet[0]) zeros++
  const bytes = []
  for (const char of clean.slice(zeros)) {
    let carry = alphabet.indexOf(char)
    if (carry < 0) throw invalidChar(name, char)
    for (let j = 0; j < bytes.length; j++) {
      carry += bytes[j] * base
      bytes[j] = carry & 255
      carry >>= 8
    }
    while (carry > 0) {
      bytes.push(carry & 255)
      carry >>= 8
    }
  }
  return Uint8Array.from([...new Array(zeros).fill(0), ...bytes.reverse()])
}

// ---- Ascii85 (Adobe) and Z85 (ZeroMQ) ---------------------------------------

const Z85 = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ.-:+=^!/*?&<>()[]{}@%$#'

function encode85(bytes, toChar, zeroGroup) {
  let output = ''
  for (let i = 0; i < bytes.length; i += 4) {
    const chunk = bytes.subarray(i, i + 4)
    const padded = [...chunk, 0, 0, 0].slice(0, 4)
    let n = ((padded[0] << 24) | (padded[1] << 16) | (padded[2] << 8) | padded[3]) >>> 0
    if (zeroGroup && n === 0 && chunk.length === 4) {
      output += 'z'
      continue
    }
    const group = []
    for (let k = 0; k < 5; k++) {
      group.unshift(toChar(n % 85))
      n = Math.floor(n / 85)
    }
    output += group.slice(0, chunk.length + 1).join('')
  }
  return output
}

function decode85(chars, fromChar, name) {
  const bytes = []
  for (let i = 0; i < chars.length; i += 5) {
    const group = chars.slice(i, i + 5)
    if (group.length === 1) {
      throw new ToolError(
        `This is not valid ${name}: its length shows that characters are missing.`,
      )
    }
    let n = 0
    for (let k = 0; k < 5; k++) n = n * 85 + (k < group.length ? fromChar(group[k]) : 84)
    if (n > 0xffffffff) throw new ToolError(`This is not valid ${name}: a group is too large.`)
    bytes.push(...[n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].slice(0, group.length - 1))
  }
  return Uint8Array.from(bytes)
}

export function encodeAscii85(bytes, { delimiters = false } = {}) {
  const body = encode85(bytes, (d) => String.fromCharCode(d + 33), true)
  return delimiters ? `<~${body}~>` : body
}

/** Accepts the <~ ~> delimiters, whitespace and "z" for four zero bytes. */
export function decodeAscii85(text) {
  const body = text.replace(/\s+/g, '').replace(/^<~/, '').replace(/~>$/, '')
  const chars = []
  for (const char of body) {
    if (char === 'z') chars.push('!', '!', '!', '!', '!')
    else if (char >= '!' && char <= 'u') chars.push(char)
    else throw invalidChar('Ascii85', char)
  }
  return decode85(chars, (char) => char.charCodeAt(0) - 33, 'Ascii85')
}

export function encodeZ85(bytes) {
  if (bytes.length % 4 !== 0) {
    throw new ToolError(
      `Z85 encodes data in groups of 4 bytes; this is ${bytes.length} bytes. Use Ascii85 for any length.`,
    )
  }
  return encode85(bytes, (d) => Z85[d], false)
}

export function decodeZ85(text) {
  const chars = [...text.replace(/\s+/g, '')]
  if (chars.length % 5 !== 0) {
    throw new ToolError('Z85 text comes in groups of 5 characters; this length is not.')
  }
  return decode85(
    chars,
    (char) => {
      const digit = Z85.indexOf(char)
      if (digit < 0) throw invalidChar('Z85', char)
      return digit
    },
    'Z85',
  )
}

// ---- Base92 (github.com/thenoviceoof/base92) --------------------------------

const base92Char = (n) =>
  n === 0 ? '!' : n <= 61 ? String.fromCharCode(34 + n) : String.fromCharCode(35 + n)

function base92Value(char) {
  if (char === '!') return 0
  const code = char.charCodeAt(0)
  if (code >= 35 && code <= 95) return code - 34
  if (code >= 97 && code <= 125) return code - 35
  throw invalidChar('Base92', char)
}

/** 13 bits become two characters; empty input is "~". */
export function encodeBase92(bytes) {
  if (bytes.length === 0) return '~'
  let bits = Array.from(bytes, (byte) => byte.toString(2).padStart(8, '0')).join('')
  let output = ''
  const pair = (n) => base92Char(Math.floor(n / 91)) + base92Char(n % 91)
  while (bits.length >= 13) {
    output += pair(parseInt(bits.slice(0, 13), 2))
    bits = bits.slice(13)
  }
  if (bits.length > 0 && bits.length < 7) output += base92Char(parseInt(bits.padEnd(6, '0'), 2))
  else if (bits.length > 0) output += pair(parseInt(bits.padEnd(13, '0'), 2))
  return output
}

export function decodeBase92(text) {
  const clean = text.trim()
  if (clean === '~') return new Uint8Array()
  let bits = ''
  const bytes = []
  const flush = () => {
    while (bits.length >= 8) {
      bytes.push(parseInt(bits.slice(0, 8), 2))
      bits = bits.slice(8)
    }
  }
  for (let i = 0; i + 1 < clean.length; i += 2) {
    const n = base92Value(clean[i]) * 91 + base92Value(clean[i + 1])
    if (n >= 8192)
      throw new ToolError('This is not valid Base92: a pair of characters is too large.')
    bits += n.toString(2).padStart(13, '0')
    flush()
  }
  if (clean.length % 2 === 1) {
    const n = base92Value(clean.at(-1))
    if (n >= 64) throw new ToolError('This is not valid Base92: the last character is too large.')
    bits += n.toString(2).padStart(6, '0')
    flush()
  }
  return Uint8Array.from(bytes)
}
