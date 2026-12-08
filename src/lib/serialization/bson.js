// BSON (bsonspec.org), decoded to MongoDB's Extended JSON (relaxed form).
import { Reader, bigValue, bytesValue } from './binary-json.js'
import { formatBytes } from '#lib/binary/bytes.js'
import { ToolError } from '#toolkit/tool-error.js'

const cstring = (r) => {
  const start = r.pos
  while (r.bytes[r.need(1)] !== 0);
  return new TextDecoder().decode(r.bytes.subarray(start, r.pos - 1))
}

const hex = (bytes) => formatBytes(bytes, 16, { separator: '' })

/** IEEE 754-2008 decimal128 (binary integer form) as a string, as MongoDB shows it. */
export function decimal128(bytes) {
  const n = BigInt(`0x${hex(bytes.slice().reverse())}`)
  const sign = n >> 127n ? '-' : ''
  const combination = (n >> 122n) & 0x1fn
  if (combination === 0x1fn) return 'NaN'
  if (combination === 0x1en) return `${sign}Infinity`
  let exponent
  let coefficient
  if (((n >> 125n) & 3n) === 3n) {
    // This form only holds coefficients too large to be valid, which mean 0.
    exponent = (n >> 111n) & 0x3fffn
    coefficient = 0n
  } else {
    exponent = (n >> 113n) & 0x3fffn
    coefficient = n & ((1n << 113n) - 1n)
    if (coefficient > 10n ** 34n - 1n) coefficient = 0n
  }
  const e = Number(exponent) - 6176
  const digits = coefficient.toString()
  const adjusted = e + digits.length - 1
  if (e <= 0 && adjusted >= -6) {
    if (e === 0) return sign + digits
    const padded = digits.padStart(-e + 1, '0')
    return `${sign}${padded.slice(0, e)}.${padded.slice(e)}`
  }
  const rest = digits.length > 1 ? `.${digits.slice(1)}` : ''
  return `${sign}${digits[0]}${rest}E${adjusted >= 0 ? '+' : ''}${adjusted}`
}

function element(r, type) {
  const v = r.view
  switch (type) {
    case 0x01:
      return v.getFloat64(r.need(8), true)
    case 0x02:
    case 0x0d:
    case 0x0e: {
      const text = r.text(v.getInt32(r.need(4), true) - 1)
      r.need(1)
      return type === 0x0d ? { $code: text } : type === 0x0e ? { $symbol: text } : text
    }
    case 0x03:
      return document(r)
    case 0x04:
      return Object.values(document(r))
    case 0x05: {
      const length = v.getInt32(r.need(4), true)
      const subtype = r.u8()
      return {
        $binary: { ...bytesValue(r.take(length)), subType: subtype.toString(16).padStart(2, '0') },
      }
    }
    case 0x06:
      return { $undefined: true }
    case 0x07:
      return { $oid: hex(r.take(12)) }
    case 0x08:
      return r.u8() !== 0
    case 0x09: {
      const ms = Number(v.getBigInt64(r.need(8), true))
      const date = new Date(ms)
      return { $date: Number.isNaN(date.getTime()) ? ms : date.toISOString() }
    }
    case 0x0a:
      return null
    case 0x0b:
      return { $regularExpression: { pattern: cstring(r), options: cstring(r) } }
    case 0x10:
      return v.getInt32(r.need(4), true)
    case 0x11: {
      const at = r.need(8)
      return { $timestamp: { t: v.getUint32(at + 4, true), i: v.getUint32(at, true) } }
    }
    case 0x12:
      return bigValue(v.getBigInt64(r.need(8), true))
    case 0x13:
      return { $numberDecimal: decimal128(r.take(16)) }
    case 0xff:
      return { $minKey: 1 }
    case 0x7f:
      return { $maxKey: 1 }
    default:
      throw new ToolError(
        `Byte ${r.pos} of this BSON data has an unknown type (0x${type.toString(16)}).`,
      )
  }
}

function document(r) {
  const start = r.pos
  const length = r.view.getInt32(r.need(4), true)
  const object = {}
  for (let type = r.u8(); type !== 0; type = r.u8()) {
    const name = cstring(r)
    object[name] = element(r, type)
  }
  if (r.pos - start !== length) {
    throw new ToolError(`A BSON document says it is ${length} bytes long but is ${r.pos - start}.`)
  }
  return object
}

/** Decodes one BSON document, or several written one after another. */
export function decodeBson(bytes) {
  const r = new Reader(bytes, 'BSON')
  const documents = []
  while (!r.done) documents.push(document(r))
  if (documents.length === 0) throw new ToolError('There is no BSON data to decode.')
  return documents.length === 1 ? documents[0] : documents
}
