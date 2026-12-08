// Protocol Buffers wire format, decoded without a schema. Field numbers
// become keys; a length-delimited field is shown as a nested message when it
// parses as one, otherwise as text, otherwise as bytes.
import { Reader, bigValue, bytesValue } from './binary-json.js'
import { ToolError } from '#toolkit/tool-error.js'

function varint(r) {
  let value = 0n
  for (let shift = 0n; shift < 70n; shift += 7n) {
    const byte = r.u8()
    value |= BigInt(byte & 0x7f) << shift
    if (byte < 0x80) return value
  }
  throw new ToolError(`A number in this Protobuf data is too long, near byte ${r.pos}.`)
}

const printable = (text) => !/[\p{Cc}�]/u.test(text.replace(/[\n\r\t]/g, ''))

function lengthDelimited(bytes) {
  if (bytes.length > 0) {
    try {
      return message(new Reader(bytes, 'Protobuf'))
    } catch {
      // Not a nested message; try text next.
    }
  }
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
    if (printable(text)) return text
  } catch {
    // Not text either.
  }
  return bytesValue(bytes)
}

function message(r) {
  const fields = {}
  while (!r.done) {
    const key = varint(r)
    const field = Number(key >> 3n)
    const wireType = Number(key & 7n)
    if (field === 0) throw new ToolError('Field number 0 is not allowed in Protobuf.')
    let value
    if (wireType === 0) value = bigValue(varint(r))
    else if (wireType === 1) value = bigValue(r.view.getBigUint64(r.need(8), true))
    else if (wireType === 2) value = lengthDelimited(r.take(Number(varint(r))))
    else if (wireType === 5) value = r.view.getUint32(r.need(4), true)
    else throw new ToolError(`Wire type ${wireType} near byte ${r.pos} is not supported.`)
    // A field seen more than once is repeated: its values become an array.
    const name = String(field)
    if (!(name in fields)) fields[name] = value
    else if (Array.isArray(fields[name])) fields[name].push(value)
    else fields[name] = [fields[name], value]
  }
  return fields
}

/** Decodes a Protobuf message. Repeated fields become arrays. */
export function decodeProtobuf(bytes) {
  if (bytes.length === 0) throw new ToolError('There is no Protobuf data to decode.')
  return message(new Reader(bytes, 'Protobuf'))
}
