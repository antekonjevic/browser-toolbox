import { describe, expect, it } from 'vitest'
import { decodeCbor } from './cbor.js'
import { ToolError } from '#toolkit/tool-error.js'

const hex = (text) => Uint8Array.from(text.match(/../g), (byte) => parseInt(byte, 16))
const decode = (text) => decodeCbor(hex(text))

// RFC 8949, Appendix A.
describe('RFC 8949 examples', () => {
  it.each([
    ['00', 0],
    ['17', 23],
    ['1818', 24],
    ['1903e8', 1000],
    ['1a000f4240', 1000000],
    ['1b000000e8d4a51000', 1000000000000],
    ['1bffffffffffffffff', '18446744073709551615'],
    ['c249010000000000000000', '18446744073709551616'],
    ['3bffffffffffffffff', '-18446744073709551616'],
    ['c349010000000000000000', '-18446744073709551617'],
    ['20', -1],
    ['3863', -100],
    ['3903e7', -1000],
    ['f93c00', 1],
    ['fb3ff199999999999a', 1.1],
    ['f93e00', 1.5],
    ['f97bff', 65504],
    ['fa47c35000', 100000],
    ['fa7f7fffff', 3.4028234663852886e38],
    ['fb7e37e43c8800759c', 1e300],
    ['f90001', 5.960464477539063e-8],
    ['f90400', 0.00006103515625],
    ['f9c400', -4],
    ['fbc010666666666666', -4.1],
    ['f97c00', Infinity],
    ['f97e00', NaN],
    ['f9fc00', -Infinity],
    ['f4', false],
    ['f5', true],
    ['f6', null],
    ['f7', { $undefined: true }],
    ['f0', { $simple: 16 }],
    ['f8ff', { $simple: 255 }],
    ['c074323031332d30332d32315432303a30343a30305a', { $date: '2013-03-21T20:04:00Z' }],
    ['c11a514b67b0', { $date: '2013-03-21T20:04:00.000Z' }],
    ['c1fb41d452d9ec200000', { $date: '2013-03-21T20:04:00.500Z' }],
    ['d74401020304', { $tag: 23, value: { $bytes: '01 02 03 04' } }],
    [
      'd82076687474703a2f2f7777772e6578616d706c652e636f6d',
      { $tag: 32, value: 'http://www.example.com' },
    ],
    ['40', { $bytes: '' }],
    ['4401020304', { $bytes: '01 02 03 04' }],
    ['60', ''],
    ['6449455446', 'IETF'],
    ['62225c', '"\\'],
    ['62c3bc', 'ü'],
    ['64f0908591', '𐅑'],
    ['80', []],
    ['8301820203820405', [1, [2, 3], [4, 5]]],
    ['a0', {}],
    ['a201020304', { 1: 2, 3: 4 }],
    ['a26161016162820203', { a: 1, b: [2, 3] }],
    ['826161a161626163', ['a', { b: 'c' }]],
    ['5f42010243030405ff', { $bytes: '01 02 03 04 05' }],
    ['7f657374726561646d696e67ff', 'streaming'],
    ['9fff', []],
    ['9f018202039f0405ffff', [1, [2, 3], [4, 5]]],
    ['bf61610161629f0203ffff', { a: 1, b: [2, 3] }],
    ['bf6346756ef563416d7421ff', { Fun: true, Amt: -2 }],
  ])('%s', (encoded, value) => {
    expect(decode(encoded)).toEqual(value)
  })

  it('keeps negative zero', () => {
    expect(Object.is(decode('f98000'), -0)).toBe(true)
  })
})

describe('decodeCbor', () => {
  it('returns several items as a list', () => {
    expect(decode('0102')).toEqual([1, 2])
  })

  it.each([
    ['', 'There is no CBOR data to decode.'],
    ['19', 'ends too early'],
    ['1c', 'length code (28)'],
    ['ff', 'stray “break”'],
    ['3f', 'is not valid here'],
    ['5f6161ff', 'mixes types'],
    ['7f4161ff', 'mixes types'],
    ['62ff00', 'not valid UTF-8'],
  ])('rejects %j', (encoded, message) => {
    const bytes = encoded ? hex(encoded) : new Uint8Array()
    expect(() => decodeCbor(bytes)).toThrow(ToolError)
    expect(() => decodeCbor(bytes)).toThrow(message)
  })
})
