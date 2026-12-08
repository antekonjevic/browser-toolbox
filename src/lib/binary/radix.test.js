import { describe, expect, it } from 'vitest'
import { baseName, convertLines, formatInteger, parseInteger } from './radix.js'
import { ToolError } from '#toolkit/tool-error.js'

describe('parseInteger', () => {
  it.each([
    ['ff', 16, 255n],
    ['0xFF', 16, 255n],
    ['#ff', 16, 255n],
    ['1111 1111', 2, 255n],
    ['0b1010', 2, 10n],
    ['0o17', 8, 15n],
    ['1,000,000', 10, 1000000n],
    ['1_000', 10, 1000n],
    ['-42', 10, -42n],
    ['+7', 10, 7n],
    ['zz', 36, 1295n],
    ['18446744073709551616', 10, 2n ** 64n],
  ])('reads %j in base %d', (text, base, value) => {
    expect(parseInteger(text, base)).toBe(value)
  })

  it.each([
    ['12', 2],
    ['g', 16],
    ['', 10],
    ['-', 10],
    ['0x', 16],
    ['1,0', 16],
  ])('rejects %j in base %d', (text, base) => {
    expect(() => parseInteger(text, base)).toThrow(ToolError)
  })

  it('explains that fractions are not supported', () => {
    expect(() => parseInteger('1.5', 10)).toThrow(
      '“1.5” is not a decimal number. Only whole numbers can be converted.',
    )
  })
})

describe('formatInteger', () => {
  it('writes in lowercase, or uppercase on request', () => {
    expect(formatInteger(255n, 16)).toBe('ff')
    expect(formatInteger(255n, 16, { uppercase: true })).toBe('FF')
    expect(formatInteger(-10n, 2)).toBe('-1010')
  })
})

describe('convertLines', () => {
  it('converts each line and keeps blank ones', () => {
    expect(convertLines('255\n\n16', 10, 16)).toBe('ff\n\n10')
  })

  it('names the line with a problem', () => {
    expect(() => convertLines('1\nx', 10, 2)).toThrow('Line 2: “x” is not a decimal number.')
    expect(() => convertLines('x', 10, 2)).toThrow(/^“x”/)
  })
})

describe('baseName', () => {
  it('names common bases', () => {
    expect(baseName(16)).toBe('hex')
    expect(baseName(36)).toBe('base 36')
  })
})
