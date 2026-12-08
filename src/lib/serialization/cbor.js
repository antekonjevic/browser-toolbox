// CBOR (RFC 8949), decoded to plain values.
import { Reader, bigValue, bytesValue } from './binary-json.js'
import { ToolError } from '#toolkit/tool-error.js'

const BREAK = Symbol('break')

function halfFloat(bits) {
  const exponent = (bits >> 10) & 0x1f
  const fraction = bits & 0x3ff
  const sign = bits & 0x8000 ? -1 : 1
  if (exponent === 0) return sign * 2 ** -14 * (fraction / 1024)
  if (exponent === 31) return fraction ? NaN : sign * Infinity
  return sign * 2 ** (exponent - 15) * (1 + fraction / 1024)
}

function argument(r, info) {
  if (info < 24) return BigInt(info)
  if (info === 24) return BigInt(r.u8())
  if (info === 25) return BigInt(r.view.getUint16(r.need(2)))
  if (info === 26) return BigInt(r.view.getUint32(r.need(4)))
  if (info === 27) return r.view.getBigUint64(r.need(8))
  throw new ToolError(
    `Byte ${r.pos} of this CBOR data has a length code (${info}) CBOR does not use.`,
  )
}

const bigFromBytes = (bytes) => bytes.reduce((n, byte) => (n << 8n) | BigInt(byte), 0n)

function tagged(tag, value) {
  if (tag === 0n && typeof value === 'string') return { $date: value }
  if (tag === 1n && typeof value === 'number')
    return { $date: new Date(value * 1000).toISOString() }
  if ((tag === 2n || tag === 3n) && value?.$bytes !== undefined) {
    const n = bigFromBytes(
      Uint8Array.from(value.$bytes.split(' ').filter(Boolean), (h) => parseInt(h, 16)),
    )
    return (tag === 2n ? n : -1n - n).toString()
  }
  return { $tag: bigValue(tag), value }
}

// Indefinite-length strings are written as a series of definite chunks.
function chunks(r, major) {
  const parts = []
  for (;;) {
    const item = read(r)
    if (item === BREAK) break
    const isBytes = item?.$bytes !== undefined
    if ((major === 2) !== isBytes || (major === 3 && typeof item !== 'string')) {
      throw new ToolError('This CBOR data mixes types inside an indefinite-length string.')
    }
    parts.push(isBytes ? item.$bytes : item)
  }
  return major === 2 ? { $bytes: parts.filter(Boolean).join(' ') } : parts.join('')
}

function read(r) {
  const initial = r.u8()
  const major = initial >> 5
  const info = initial & 31
  if (info === 31) {
    if (major === 7) return BREAK
    if (major === 2 || major === 3) return chunks(r, major)
    if (major === 4) {
      const items = []
      for (let item = read(r); item !== BREAK; item = read(r)) items.push(item)
      return items
    }
    if (major === 5) {
      const object = {}
      for (let key = read(r); key !== BREAK; key = read(r)) object[keyName(key)] = read(r)
      return object
    }
    throw new ToolError(`Byte ${r.pos} of this CBOR data is not valid here.`)
  }
  if (major === 7) {
    if (info === 25) return halfFloat(r.view.getUint16(r.need(2)))
    if (info === 26) return r.view.getFloat32(r.need(4))
    if (info === 27) return r.view.getFloat64(r.need(8))
    const simple = info === 24 ? r.u8() : info
    if (simple === 20) return false
    if (simple === 21) return true
    if (simple === 22) return null
    if (simple === 23) return { $undefined: true }
    return { $simple: simple }
  }
  const n = argument(r, info)
  switch (major) {
    case 0:
      return bigValue(n)
    case 1:
      return bigValue(-1n - n)
    case 2:
      return bytesValue(r.take(Number(n)))
    case 3:
      return r.text(Number(n))
    case 4:
      return Array.from({ length: Number(n) }, () => read(r))
    case 5: {
      const object = {}
      for (let i = 0; i < n; i++) object[keyName(read(r))] = read(r)
      return object
    }
    default:
      return tagged(n, read(r))
  }
}

const keyName = (key) => (typeof key === 'string' ? key : JSON.stringify(key))

/** Decodes one CBOR item, or several written one after another. */
export function decodeCbor(bytes) {
  const r = new Reader(bytes, 'CBOR')
  const values = []
  while (!r.done) {
    const value = read(r)
    if (value === BREAK) throw new ToolError('This CBOR data has a stray “break” byte (0xff).')
    values.push(value)
  }
  if (values.length === 0) throw new ToolError('There is no CBOR data to decode.')
  return values.length === 1 ? values[0] : values
}
