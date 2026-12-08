import { describe, expect, it } from 'vitest'
import { decodeProtobuf } from './protobuf.js'
import { ToolError } from '#toolkit/tool-error.js'

const hex = (text) =>
  Uint8Array.from(text.replace(/\s+/g, '').match(/../g) ?? [], (b) => parseInt(b, 16))
const decode = (text) => decodeProtobuf(hex(text))

describe('decodeProtobuf', () => {
  // The examples from the Protocol Buffers encoding guide.
  it('decodes the guide’s examples', () => {
    expect(decode('08 96 01')).toEqual({ 1: 150 })
    expect(decode('12 07 74 65 73 74 69 6e 67')).toEqual({ 2: 'testing' })
    expect(decode('1a 03 08 96 01')).toEqual({ 3: { 1: 150 } })
  })

  it('collects repeated fields into arrays', () => {
    expect(decode('08 01 08 02 08 03')).toEqual({ 1: [1, 2, 3] })
  })

  it('reads fixed-width fields and large varints', () => {
    expect(decode('21 0100000000000000 2d 02000000')).toEqual({ 4: 1, 5: 2 })
    expect(decode('08 ffffffffffffffffff01')).toEqual({ 1: '18446744073709551615' })
  })

  it('shows bytes that are neither a message nor text as bytes', () => {
    expect(decode('0a 02 ff fe')).toEqual({ 1: { $bytes: 'ff fe' } })
    expect(decode('0a 00')).toEqual({ 1: '' })
    expect(decode('0a 01 01')).toEqual({ 1: { $bytes: '01' } })
  })

  it.each([
    ['', 'There is no Protobuf data'],
    ['00 01', 'Field number 0'],
    ['0b', 'Wire type 3'],
    ['08 ffffffffffffffffffff01', 'too long'],
    ['08', 'ends too early'],
  ])('rejects %j', (encoded, message) => {
    expect(() => decode(encoded)).toThrow(ToolError)
    expect(() => decode(encoded)).toThrow(message)
  })
})
