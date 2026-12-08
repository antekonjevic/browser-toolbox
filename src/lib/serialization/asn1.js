// Reading ASN.1 encoded as DER, or BER with its indefinite lengths: the tree
// of tags and values inside keys, certificates and signing requests.
import { base64ToBytes } from '#lib/binary/base64.js'
import { formatBytes } from '#lib/binary/bytes.js'
import { OID_NAMES } from './oid-names.js'
import { ToolError } from '#toolkit/tool-error.js'

const MAX_DEPTH = 64
const CLASSES = ['universal', 'application', 'context', 'private']

const UNIVERSAL = {
  1: 'BOOLEAN',
  2: 'INTEGER',
  3: 'BIT STRING',
  4: 'OCTET STRING',
  5: 'NULL',
  6: 'OBJECT IDENTIFIER',
  7: 'ObjectDescriptor',
  8: 'EXTERNAL',
  9: 'REAL',
  10: 'ENUMERATED',
  12: 'UTF8String',
  13: 'RELATIVE-OID',
  16: 'SEQUENCE',
  17: 'SET',
  18: 'NumericString',
  19: 'PrintableString',
  20: 'TeletexString',
  21: 'VideotexString',
  22: 'IA5String',
  23: 'UTCTime',
  24: 'GeneralizedTime',
  25: 'GraphicString',
  26: 'VisibleString',
  27: 'GeneralString',
  28: 'UniversalString',
  30: 'BMPString',
}

// Strings whose bytes are one character each.
const SINGLE_BYTE_STRINGS = new Set([7, 18, 19, 20, 21, 22, 25, 26, 27])

const cutShort = (offset) =>
  new ToolError(`The data ends inside the value that starts at byte ${offset}.`)

/** The tag's name: SEQUENCE, [0], [APPLICATION 1] and so on. */
function tagName(tagClass, tagNumber) {
  if (tagClass === 'context') return `[${tagNumber}]`
  if (tagClass === 'universal') return UNIVERSAL[tagNumber] ?? `[UNIVERSAL ${tagNumber}]`
  return `[${tagClass.toUpperCase()} ${tagNumber}]`
}

const hex = (bytes) => formatBytes(bytes, 16)
const printable = (bytes) => bytes.length > 0 && bytes.every((b) => b >= 0x20 && b < 0x7f)
const latin1 = (bytes) => String.fromCharCode(...bytes)

function integer(bytes) {
  if (bytes.length === 0) return '(empty)'
  let value = BigInt(`0x${hex(bytes).replace(/ /g, '')}`)
  if (bytes[0] & 0x80) value -= 1n << BigInt(bytes.length * 8)
  if (bytes.length <= 8) return value.toString()
  const bits = value.toString(2).replace('-', '').length
  return `${bits}-bit number: ${hex(bytes)}`
}

function objectIdentifier(bytes, relative) {
  if (bytes.length === 0 || bytes[bytes.length - 1] & 0x80) return null
  const arcs = []
  let value = 0n
  for (const byte of bytes) {
    value = value * 128n + BigInt(byte & 0x7f)
    if (!(byte & 0x80)) {
      arcs.push(value)
      value = 0n
    }
  }
  if (!relative) {
    // The first number holds the first two arcs: 40 × first + second.
    const first = arcs[0] < 80n ? arcs[0] / 40n : 2n
    arcs.splice(0, 1, first, arcs[0] - first * 40n)
  }
  const dotted = arcs.join('.')
  return OID_NAMES[dotted] ? `${dotted} ${OID_NAMES[dotted]}` : dotted
}

const TIME = {
  utc: /^(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})?Z$/,
  generalized: /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})?(?:[.,]\d+)?Z$/,
}

/** UTCTime or GeneralizedTime, with the date it stands for when it is in UTC. */
function time(bytes, generalized) {
  const raw = latin1(bytes)
  const parts = (generalized ? TIME.generalized : TIME.utc).exec(raw)
  if (!parts) return raw
  const [, year, month, day, hour, minute, second = '00'] = parts
  // UTCTime years 50 to 99 are 1950 to 1999 (RFC 5280, section 4.1.2.5.1).
  const fullYear = generalized ? year : `${Number(year) >= 50 ? 19 : 20}${year}`
  return `${raw} (${fullYear}-${month}-${day} ${hour}:${minute}:${second} UTC)`
}

function text(bytes, tagNumber) {
  try {
    if (tagNumber === 12) return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
    if (tagNumber === 30) return new TextDecoder('utf-16be', { fatal: true }).decode(bytes)
  } catch {
    return hex(bytes)
  }
  // UniversalString: UTF-32BE, four bytes a character.
  const codes = []
  for (let i = 0; i + 3 < bytes.length; i += 4) {
    codes.push(((bytes[i] << 24) | (bytes[i + 1] << 16) | (bytes[i + 2] << 8) | bytes[i + 3]) >>> 0)
  }
  const valid = bytes.length % 4 === 0 && codes.every((code) => code <= 0x10ffff)
  return valid ? String.fromCodePoint(...codes) : hex(bytes)
}

/**
 * DER inside a BIT STRING or OCTET STRING, as certificates use for public
 * keys and extensions: one value that fills the content exactly, else null.
 */
function encapsulated(bytes, start, end, depth, needsConstructed) {
  if (end - start < 2) return null
  try {
    const nodes = readAll(bytes, start, end, depth)
    const [node] = nodes
    const known = node.tagClass === 'universal' && UNIVERSAL[node.tagNumber]
    if (nodes.length !== 1 || !known || (needsConstructed && !node.constructed)) return null
    return nodes
  } catch {
    // Not DER after all: the content is shown as bytes.
    return null
  }
}

/** The value of a primitive (not constructed) element, in words; or encapsulated children. */
function describe(node, bytes, start, end, depth) {
  const content = bytes.subarray(start, end)
  if (node.tagClass !== 'universal') {
    return printable(content) ? `${hex(content)} “${latin1(content)}”` : hex(content)
  }
  switch (node.tagNumber) {
    case 1:
      return content.length === 1 ? (content[0] ? 'TRUE' : 'FALSE') : hex(content)
    case 2:
    case 10:
      return integer(content)
    case 3: {
      const unused = content[0]
      if (unused === undefined || unused > 7) return hex(content)
      if (unused === 0) {
        node.children = encapsulated(bytes, start + 1, end, depth, true)
        if (node.children) return ''
      }
      const data = content.subarray(1)
      if (data.length > 0 && data.length <= 4) {
        const bits = [...data].map((b) => b.toString(2).padStart(8, '0')).join('')
        return bits.slice(0, bits.length - unused)
      }
      return unused ? `${hex(data)} (${unused} unused bits)` : hex(data)
    }
    case 4:
      node.children = encapsulated(bytes, start, end, depth, false)
      if (node.children) return ''
      return printable(content) ? `${hex(content)} “${latin1(content)}”` : hex(content)
    case 5:
      return ''
    case 6:
    case 13:
      return objectIdentifier(content, node.tagNumber === 13) ?? hex(content)
    case 12:
    case 28:
    case 30:
      return text(content, node.tagNumber)
    case 23:
    case 24:
      return time(content, node.tagNumber === 24)
    default:
      return SINGLE_BYTE_STRINGS.has(node.tagNumber) ? latin1(content) : hex(content)
  }
}

function readNode(bytes, pos, end, depth) {
  if (depth > MAX_DEPTH) throw new ToolError('This is nested too deeply to be real ASN.1.')
  const offset = pos
  const first = bytes[pos++]
  const tagClass = CLASSES[first >> 6]
  const constructed = (first & 0x20) !== 0
  let tagNumber = first & 0x1f
  if (tagNumber === 0x1f) {
    tagNumber = 0
    let byte
    do {
      if (pos >= end) throw cutShort(offset)
      byte = bytes[pos++]
      tagNumber = tagNumber * 128 + (byte & 0x7f)
    } while (byte & 0x80)
    if (tagNumber > 0xffffffff)
      throw new ToolError(`At byte ${offset}: the tag number is too large.`)
  }
  if (pos >= end) throw cutShort(offset)
  let length = bytes[pos++]
  const indefinite = length === 0x80
  if (indefinite && !constructed) {
    throw new ToolError(
      `At byte ${offset}: only a constructed value can have an indefinite length.`,
    )
  }
  if (length > 0x80) {
    const count = length & 0x7f
    if (count > 6) throw new ToolError(`At byte ${offset}: the length is too large to be real.`)
    length = 0
    for (let i = 0; i < count; i++) {
      if (pos >= end) throw cutShort(offset)
      length = length * 256 + bytes[pos++]
    }
  }

  const node = { offset, tagClass, tagNumber, constructed, indefinite, children: null, value: '' }
  node.name = tagName(tagClass, tagNumber)
  const start = pos
  if (indefinite) {
    // Elements follow until the end-of-contents marker, two zero bytes.
    node.children = []
    for (;;) {
      if (pos + 2 > end) throw cutShort(offset)
      if (bytes[pos] === 0 && bytes[pos + 1] === 0) break
      const child = readNode(bytes, pos, end, depth + 1)
      node.children.push(child)
      pos = child.end
    }
    node.length = pos - start
    pos += 2
  } else {
    if (start + length > end) throw cutShort(offset)
    node.length = length
    pos = start + length
    if (constructed) node.children = readAll(bytes, start, pos, depth + 1)
    else node.value = describe(node, bytes, start, pos, depth + 1)
  }
  node.headerLength = start - offset
  node.end = pos
  return node
}

function readAll(bytes, start, end, depth) {
  const nodes = []
  for (let pos = start; pos < end;) {
    const node = readNode(bytes, pos, end, depth)
    nodes.push(node)
    pos = node.end
  }
  return nodes
}

/**
 * Reads DER or BER bytes into a tree. Each element has `name`, `value` (the
 * primitive value in words), `children` (or null), `offset`, `headerLength`
 * and `length` (of the content).
 */
export function parseAsn1(bytes) {
  if (bytes.length === 0) throw new ToolError('There are no bytes to read.')
  return readAll(bytes, 0, bytes.length, 0)
}

/**
 * Reads pasted input: PEM (every block in it), hex or Base64. Returns a list
 * of { label, format, bytes }.
 */
export function readAsn1Input(input) {
  const pem = [...input.matchAll(/-----BEGIN ([^-\r\n]+)-----([\s\S]*?)-----END \1-----/g)]
  if (pem.length > 0) {
    return pem.map(([, label, body]) => ({
      label,
      format: 'PEM',
      // Encrypted PEM has header lines (Proc-Type: …) before the Base64.
      bytes: base64ToBytes(body.replace(/^[\w-]+:.*$/gm, '')),
    }))
  }
  const compact = input.replace(/[\s:]/g, '').replace(/^0x/i, '')
  if (/^(?:[0-9a-f]{2})+$/i.test(compact)) {
    return [
      {
        label: null,
        format: 'hex',
        bytes: Uint8Array.from(compact.match(/../g), (pair) => parseInt(pair, 16)),
      },
    ]
  }
  try {
    return [{ label: null, format: 'Base64', bytes: base64ToBytes(input) }]
  } catch {
    throw new ToolError('This is not PEM, hex or Base64.')
  }
}

/** What follows an element's name: its size, or its value in words. */
export function nodeDetail(node) {
  if (!node.children) return node.value
  const count = `${node.children.length} element${node.children.length === 1 ? '' : 's'}`
  return node.constructed ? `(${count})` : `(holding ${count})`
}

/** One line of the text form: name, then size or value. */
export const describeNode = (node) => [node.name, nodeDetail(node)].filter(Boolean).join(' ')

/** The tree as indented text, two spaces a level. */
export function asn1Text(nodes, depth = 0) {
  return nodes
    .flatMap((node) => [
      '  '.repeat(depth) + describeNode(node),
      ...(node.children?.length ? [asn1Text(node.children, depth + 1)] : []),
    ])
    .join('\n')
}
