// Shared by the binary format decoders: reading their input and showing the
// decoded value as JSON. Values JSON has no type for get a marker object.
import { base64ToBytes } from '#lib/binary/base64.js'
import { formatBytes, parseBytes } from '#lib/binary/bytes.js'
import { ToolError } from '#toolkit/tool-error.js'

/** Hex (with or without spaces) or Base64, picked by `encoding`. */
export const readEncoded = (input, encoding) =>
  encoding === 'base64' ? base64ToBytes(input) : parseBytes(input, 16)

export const bytesValue = (bytes) => ({ $bytes: formatBytes(bytes, 16) })

/** A 64-bit integer as a number when it fits exactly, otherwise as a string. */
export const bigValue = (big) =>
  big >= BigInt(Number.MIN_SAFE_INTEGER) && big <= BigInt(Number.MAX_SAFE_INTEGER)
    ? Number(big)
    : big.toString()

/** JSON for the decoded value. NaN and infinities become strings. */
export const toJson = (value) =>
  JSON.stringify(value, (_, v) => (typeof v === 'number' && !Number.isFinite(v) ? String(v) : v), 2)

/** Reads bytes in order, with a clear error when the data ends too early. */
export class Reader {
  constructor(bytes, name) {
    this.bytes = bytes
    this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
    this.pos = 0
    this.name = name
  }

  get done() {
    return this.pos >= this.bytes.length
  }

  need(n) {
    if (this.pos + n > this.bytes.length) {
      throw new ToolError(`This ${this.name} data ends too early, at byte ${this.bytes.length}.`)
    }
    const at = this.pos
    this.pos += n
    return at
  }

  u8() {
    return this.bytes[this.need(1)]
  }

  take(n) {
    const at = this.need(n)
    return this.bytes.subarray(at, at + n)
  }

  text(n) {
    const bytes = this.take(n)
    try {
      return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
    } catch {
      throw new ToolError(`This ${this.name} data has a string that is not valid UTF-8.`)
    }
  }
}
