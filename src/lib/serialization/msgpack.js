// MessagePack (msgpack.org/spec), decoded to plain values.
import { Reader, bigValue, bytesValue } from './binary-json.js'
import { ToolError } from '#toolkit/tool-error.js'

function timestamp(data) {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength)
  let seconds
  let nanos = 0
  if (data.length === 4) seconds = view.getUint32(0)
  else if (data.length === 8) {
    const high = view.getUint32(0)
    nanos = high >>> 2
    seconds = (high & 3) * 2 ** 32 + view.getUint32(4)
  } else {
    nanos = view.getUint32(0)
    seconds = Number(view.getBigInt64(4))
  }
  const date = new Date(seconds * 1000 + Math.floor(nanos / 1e6))
  return { $timestamp: Number.isNaN(date.getTime()) ? `${seconds}s` : date.toISOString() }
}

function read(r) {
  const type = r.u8()
  const v = r.view
  if (type <= 0x7f) return type
  if (type >= 0xe0) return type - 0x100
  if (type >= 0x80 && type <= 0x8f) return map(r, type & 15)
  if (type >= 0x90 && type <= 0x9f) return array(r, type & 15)
  if (type >= 0xa0 && type <= 0xbf) return r.text(type & 31)
  switch (type) {
    case 0xc0:
      return null
    case 0xc2:
      return false
    case 0xc3:
      return true
    case 0xc4:
      return bytesValue(r.take(r.u8()))
    case 0xc5:
      return bytesValue(r.take(v.getUint16(r.need(2))))
    case 0xc6:
      return bytesValue(r.take(v.getUint32(r.need(4))))
    case 0xc7:
      return ext(r, r.u8())
    case 0xc8:
      return ext(r, v.getUint16(r.need(2)))
    case 0xc9:
      return ext(r, v.getUint32(r.need(4)))
    case 0xca:
      return v.getFloat32(r.need(4))
    case 0xcb:
      return v.getFloat64(r.need(8))
    case 0xcc:
      return r.u8()
    case 0xcd:
      return v.getUint16(r.need(2))
    case 0xce:
      return v.getUint32(r.need(4))
    case 0xcf:
      return bigValue(v.getBigUint64(r.need(8)))
    case 0xd0:
      return v.getInt8(r.need(1))
    case 0xd1:
      return v.getInt16(r.need(2))
    case 0xd2:
      return v.getInt32(r.need(4))
    case 0xd3:
      return bigValue(v.getBigInt64(r.need(8)))
    case 0xd4:
      return ext(r, 1)
    case 0xd5:
      return ext(r, 2)
    case 0xd6:
      return ext(r, 4)
    case 0xd7:
      return ext(r, 8)
    case 0xd8:
      return ext(r, 16)
    case 0xd9:
      return r.text(r.u8())
    case 0xda:
      return r.text(v.getUint16(r.need(2)))
    case 0xdb:
      return r.text(v.getUint32(r.need(4)))
    case 0xdc:
      return array(r, v.getUint16(r.need(2)))
    case 0xdd:
      return array(r, v.getUint32(r.need(4)))
    case 0xde:
      return map(r, v.getUint16(r.need(2)))
    case 0xdf:
      return map(r, v.getUint32(r.need(4)))
    default:
      throw new ToolError(`0xc1 at byte ${r.pos} is never used in MessagePack.`)
  }
}

function ext(r, length) {
  const type = r.view.getInt8(r.need(1))
  const data = r.take(length)
  return type === -1 ? timestamp(data) : { $ext: type, ...bytesValue(data) }
}

const array = (r, n) => Array.from({ length: n }, () => read(r))

function map(r, n) {
  const object = {}
  for (let i = 0; i < n; i++) {
    const key = read(r)
    object[typeof key === 'string' ? key : JSON.stringify(key)] = read(r)
  }
  return object
}

/** Decodes one MessagePack value, or several written one after another. */
export function decodeMsgpack(bytes) {
  const r = new Reader(bytes, 'MessagePack')
  const values = []
  while (!r.done) values.push(read(r))
  if (values.length === 0) throw new ToolError('There is no MessagePack data to decode.')
  return values.length === 1 ? values[0] : values
}
