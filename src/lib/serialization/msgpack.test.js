import { describe, expect, it } from 'vitest'
import { decodeMsgpack } from './msgpack.js'
import { ToolError } from '#toolkit/tool-error.js'

const hex = (text) => Uint8Array.from(text.replace(/ /g, '').match(/../g), (b) => parseInt(b, 16))
const decode = (text) => decodeMsgpack(hex(text))

// Built from the MessagePack specification, one format at a time.
describe('MessagePack formats', () => {
  it.each([
    ['00', 0],
    ['7f', 127],
    ['ff', -1],
    ['e0', -32],
    ['cc ff', 255],
    ['cd 0100', 256],
    ['ce 00010000', 65536],
    ['cf 0000000100000000', 4294967296],
    ['cf ffffffffffffffff', '18446744073709551615'],
    ['d0 80', -128],
    ['d1 8000', -32768],
    ['d2 80000000', -2147483648],
    ['d3 8000000000000000', '-9223372036854775808'],
    ['c0', null],
    ['c2', false],
    ['c3', true],
    ['ca 3fc00000', 1.5],
    ['cb 3ff8000000000000', 1.5],
    ['a3 616263', 'abc'],
    ['d9 03 616263', 'abc'],
    ['da 0003 616263', 'abc'],
    ['db 00000003 616263', 'abc'],
    ['c4 02 0102', { $bytes: '01 02' }],
    ['c5 0002 0102', { $bytes: '01 02' }],
    ['c6 00000002 0102', { $bytes: '01 02' }],
    ['92 01 02', [1, 2]],
    ['dc 0002 01 02', [1, 2]],
    ['dd 00000002 01 02', [1, 2]],
    ['82 a161 01 a162 92 02 03', { a: 1, b: [2, 3] }],
    ['de 0001 a161 01', { a: 1 }],
    ['df 00000001 a161 01', { a: 1 }],
    ['81 01 02', { 1: 2 }],
    ['d4 05 aa', { $ext: 5, $bytes: 'aa' }],
    ['d5 05 aabb', { $ext: 5, $bytes: 'aa bb' }],
    ['d6 05 aabbccdd', { $ext: 5, $bytes: 'aa bb cc dd' }],
    ['d7 fb 0000000000000001', { $ext: -5, $bytes: '00 00 00 00 00 00 00 01' }],
    [
      'd8 05 000102030405060708090a0b0c0d0e0f',
      { $ext: 5, $bytes: '00 01 02 03 04 05 06 07 08 09 0a 0b 0c 0d 0e 0f' },
    ],
    ['c7 03 05 aabbcc', { $ext: 5, $bytes: 'aa bb cc' }],
    ['c8 0001 05 aa', { $ext: 5, $bytes: 'aa' }],
    ['c9 00000001 05 aa', { $ext: 5, $bytes: 'aa' }],
  ])('%s', (encoded, value) => {
    expect(decode(encoded)).toEqual(value)
  })
})

describe('timestamps (extension type -1)', () => {
  it('reads the 32, 64 and 96-bit forms', () => {
    expect(decode('d6 ff 00000000')).toEqual({ $timestamp: '1970-01-01T00:00:00.000Z' })
    // 64-bit: 500,000,000 nanoseconds in the top 30 bits, then 34 bits of seconds.
    const high = ((500_000_000 << 2) >>> 0).toString(16).padStart(8, '0')
    expect(decode(`d7 ff ${high} 00000001`)).toEqual({ $timestamp: '1970-01-01T00:00:01.500Z' })
    expect(decode('c7 0c ff 00000000 ffffffffffffffff')).toEqual({
      $timestamp: '1969-12-31T23:59:59.000Z',
    })
    expect(decode('c7 0c ff 00000000 7fffffffffffffff')).toEqual({
      $timestamp: '9223372036854776000s',
    })
  })
})

describe('decodeMsgpack', () => {
  it('returns several values as a list', () => {
    expect(decode('01 02')).toEqual([1, 2])
  })

  it.each([
    ['c1', 'never used'],
    ['cd 01', 'ends too early'],
    ['a2 ff fe', 'not valid UTF-8'],
  ])('rejects %j', (encoded, message) => {
    expect(() => decode(encoded)).toThrow(message)
  })

  it('rejects empty input', () => {
    expect(() => decodeMsgpack(new Uint8Array())).toThrow(ToolError)
  })
})
