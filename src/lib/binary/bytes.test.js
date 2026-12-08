import { describe, expect, it } from 'vitest'
import {
  codePoints,
  decodeUtf8,
  formatBytes,
  fromCodePoints,
  parseBytes,
  readBytes,
  showBytes,
  utf8,
  validateUtf8,
} from './bytes.js'
import { ToolError } from '#toolkit/tool-error.js'

const hi = Uint8Array.from([0x48, 0x69])

describe('formatBytes', () => {
  it('pads each byte to its width', () => {
    expect(formatBytes(hi, 16)).toBe('48 69')
    expect(formatBytes(Uint8Array.from([10, 255]), 16, { uppercase: true })).toBe('0A FF')
    expect(formatBytes(hi, 2, { separator: '' })).toBe('0100100001101001')
    expect(formatBytes(Uint8Array.from([8]), 8)).toBe('010')
    expect(formatBytes(hi, 10, { separator: ', ' })).toBe('72, 105')
  })
})

describe('parseBytes', () => {
  it.each([
    ['48 69', 16],
    ['4869', 16],
    ['0x48, 0x69', 16],
    ['\\x48\\x69', 16],
    ['%48%69', 16],
    ['01001000 01101001', 2],
    ['0100100001101001', 2],
    ['1001000 1101001', 2],
    ['110 151', 8],
    ['110151', 8],
    ['72 105', 10],
    ['72,105', 10],
  ])('reads %j in base %d', (text, base) => {
    expect(parseBytes(text, base)).toEqual(hi)
  })

  it('reads nothing from empty input', () => {
    expect(parseBytes('  ', 16)).toEqual(new Uint8Array())
  })

  it('rejects digits that run together unevenly', () => {
    expect(() => parseBytes('486', 16)).toThrow(/Each hex byte has 2 digits; this input has 3/)
  })

  it.each([
    ['zz', 16],
    ['256', 10],
    ['2', 2],
    ['777', 8],
    ['1 x', 10],
  ])('rejects %j in base %d', (text, base) => {
    expect(() => parseBytes(text, base)).toThrow(ToolError)
  })
})

describe('UTF-8', () => {
  it('round-trips text', () => {
    expect(decodeUtf8(utf8('café 👍'))).toBe('café 👍')
  })

  it('reports invalid bytes', () => {
    expect(() => decodeUtf8(Uint8Array.from([0xff]))).toThrow(ToolError)
  })
})

describe('code points', () => {
  it('lists code points, one per character', () => {
    expect(codePoints('Hi 👍')).toEqual([72, 105, 32, 128077])
  })

  it('reads them back', () => {
    expect(fromCodePoints('72 105, 32\n128077')).toBe('Hi 👍')
    expect(fromCodePoints('')).toBe('')
  })

  it.each(['1114112', 'x', '-1', '1.5'])('rejects %j', (text) => {
    expect(() => fromCodePoints(text)).toThrow(ToolError)
  })
})

describe('validateUtf8', () => {
  const check = (...bytes) => validateUtf8(Uint8Array.from(bytes))

  it('counts the characters in valid UTF-8', () => {
    expect(check()).toEqual({ characters: 0 })
    expect(validateUtf8(utf8('aé€👍'))).toEqual({ characters: 4 })
    expect(check(0xed, 0x9f, 0xbf)).toEqual({ characters: 1 }) // U+D7FF
    expect(check(0xf4, 0x8f, 0xbf, 0xbf)).toEqual({ characters: 1 }) // U+10FFFF
  })

  it.each([
    [[0x80], 0, '0x80 continues a character that never started'],
    [[0xc0, 0x80], 0, '0xc0 never appears in UTF-8'],
    [[0xff], 0, '0xff never appears in UTF-8'],
    [[0x61, 0xe2, 0x82], 3, 'the character that starts with 0xe2 is cut off'],
    [[0xe0, 0x80, 0x80], 1, '0x80 cannot follow in the character that starts with 0xe0'],
    [[0xed, 0xa0, 0x80], 1, '0xa0 cannot follow in the character that starts with 0xed'],
    [[0xf0, 0x80, 0x80, 0x80], 1, '0x80 cannot follow in the character that starts with 0xf0'],
    [[0xf4, 0x90, 0x80, 0x80], 1, '0x90 cannot follow in the character that starts with 0xf4'],
    [[0xe2, 0x82, 0x41], 2, '0x41 cannot follow in the character that starts with 0xe2'],
  ])('finds the problem in %j', (bytes, index, problem) => {
    expect(check(...bytes)).toEqual({ index, problem })
  })
})

describe('readBytes and showBytes', () => {
  it('treat input as text or hex', () => {
    expect(readBytes('Hi', 'text')).toEqual(hi)
    expect(readBytes('4869', 'hex')).toEqual(hi)
    expect(showBytes(hi, 'text')).toBe('Hi')
    expect(showBytes(hi, 'hex')).toBe('48 69')
  })
})
