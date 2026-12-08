import { describe, expect, it } from 'vitest'
import { decimal128, decodeBson } from './bson.js'
import { ToolError } from '#toolkit/tool-error.js'

const hex = (text) => Uint8Array.from(text.replace(/\s+/g, '').match(/../g), (b) => parseInt(b, 16))
const le32 = (n) =>
  [n, n >> 8, n >> 16, n >> 24].map((b) => (b & 255).toString(16).padStart(2, '0')).join('')
const cstr = (s) =>
  Array.from(new TextEncoder().encode(`${s}\0`), (b) => b.toString(16).padStart(2, '0')).join('')
/** A document holding one element: type, name "x", and the value's bytes. */
const doc = (type, value) => {
  const body = `${type}${cstr('x')}${value}00`
  return hex(`${le32(4 + body.length / 2)}${body}`)
}

describe('bsonspec.org examples', () => {
  it('decodes {"hello": "world"}', () => {
    expect(decodeBson(hex('16000000 02 68656c6c6f00 06000000 776f726c6400 00'))).toEqual({
      hello: 'world',
    })
  })

  it('decodes {"BSON": ["awesome", 5.05, 1986]}', () => {
    const bytes = hex(`31000000 04 42534f4e00 26000000
      02 3000 08000000 617765736f6d6500
      01 3100 333333333333 1440
      10 3200 c2070000
      00 00`)
    expect(decodeBson(bytes)).toEqual({ BSON: ['awesome', 5.05, 1986] })
  })
})

describe('element types', () => {
  it.each([
    ['03', '0500000000', {}],
    ['05', `${le32(2)}80 0102`, { $binary: { $bytes: '01 02', subType: '80' } }],
    ['06', '', { $undefined: true }],
    ['07', '507f1f77bcf86cd799439011', { $oid: '507f1f77bcf86cd799439011' }],
    ['08', '01', true],
    ['08', '00', false],
    ['09', '0000000000000000', { $date: '1970-01-01T00:00:00.000Z' }],
    ['09', 'ffffffffffffff7f', { $date: 9223372036854776000 }],
    ['0a', '', null],
    ['0b', `${cstr('^a')}${cstr('i')}`, { $regularExpression: { pattern: '^a', options: 'i' } }],
    ['0d', `${le32(2)}${cstr('f')}`, { $code: 'f' }],
    ['0e', `${le32(2)}${cstr('s')}`, { $symbol: 's' }],
    ['11', `${le32(7)}${le32(1600000000)}`, { $timestamp: { t: 1600000000, i: 7 } }],
    ['12', 'ffffffffffffffff', -1],
    ['12', '0000000000000080', '-9223372036854775808'],
    ['13', '01000000000000000000000000004030', { $numberDecimal: '1' }],
    ['ff', '', { $minKey: 1 }],
    ['7f', '', { $maxKey: 1 }],
  ])('type %s', (type, value, expected) => {
    expect(decodeBson(doc(type, value))).toEqual({ x: expected })
  })
})

describe('decodeBson', () => {
  it('returns several documents as a list', () => {
    expect(decodeBson(hex('0500000000 0500000000'))).toEqual([{}, {}])
  })

  it.each([
    [new Uint8Array(), 'There is no BSON data'],
    [hex('06000000 00 00'), 'says it is 6 bytes long but is 5'],
    [doc('99', ''), 'unknown type (0x99)'],
    [hex('0a000000 02 7800 05000000'), 'ends too early'],
  ])('rejects bad input %#', (bytes, message) => {
    expect(() => decodeBson(bytes)).toThrow(ToolError)
    expect(() => decodeBson(bytes)).toThrow(message)
  })
})

describe('decimal128', () => {
  /** Little-endian bytes for coefficient × 10^exponent. */
  const d128 = (coefficient, exponent, negative = false) => {
    let n = (BigInt(exponent + 6176) << 113n) | BigInt(coefficient)
    if (negative) n |= 1n << 127n
    return Uint8Array.from({ length: 16 }, (_, i) => Number((n >> BigInt(8 * i)) & 255n))
  }

  it.each([
    [1, 0, false, '1'],
    [0, 0, false, '0'],
    [1, -1, false, '0.1'],
    [12345, -2, true, '-123.45'],
    [123, -7, false, '0.0000123'],
    [1, -7, false, '1E-7'],
    [123, 3, false, '1.23E+5'],
    [5, 2, false, '5E+2'],
  ])('%d × 10^%d', (coefficient, exponent, negative, text) => {
    expect(decimal128(d128(coefficient, exponent, negative))).toBe(text)
  })

  it('reads special values and too-large coefficients', () => {
    const special = (top) => Uint8Array.from({ length: 16 }, (_, i) => (i === 15 ? top : 0))
    expect(decimal128(special(0x7c))).toBe('NaN')
    expect(decimal128(special(0x78))).toBe('Infinity')
    expect(decimal128(special(0xf8))).toBe('-Infinity')
    expect(decimal128(special(0x60))).toBe('0E-6176')
    expect(decimal128(d128(10n ** 34n, 0))).toBe('0')
  })
})
