import { describe, expect, it } from 'vitest'
import { FILETIME_EPOCH, FILETIME_MAX, fixedDecimal, readFixedDecimal } from './filetime.js'

describe('FILETIME', () => {
  it('starts 369 years before Unix time', () => {
    expect(FILETIME_EPOCH).toBe(BigInt(-Date.UTC(1601, 0, 1)) * 10_000n)
    expect(FILETIME_MAX).toBe(9_223_372_036_854_775_807n)
  })

  it.each([
    [0n, 7, '0'],
    [17_672_256_000_000_000n, 7, '1767225600'],
    [17_672_256_001_234_567n, 7, '1767225600.1234567'],
    [17_672_256_005_000_000n, 7, '1767225600.5'],
    [-1n, 7, '-0.0000001'],
    [-116_444_736_000_000_000n, 7, '-11644473600'],
    [12_345n, 4, '1.2345'],
    [5n, 0, '5'],
  ])('writes %s with %i places as %s', (value, places, text) => {
    expect(fixedDecimal(value, places)).toBe(text)
    expect(readFixedDecimal(text, places)).toBe(value)
  })

  it('reads numbers the way people paste them, and drops digits it cannot keep', () => {
    expect(readFixedDecimal(' 1,767,225,600 ', 7)).toBe(17_672_256_000_000_000n)
    expect(readFixedDecimal('1.23456789', 4)).toBe(12_345n)
    expect(readFixedDecimal('-0.5', 1)).toBe(-5n)
    expect(readFixedDecimal('1e9', 7)).toBeNull()
    expect(readFixedDecimal('', 7)).toBeNull()
    expect(readFixedDecimal('0x1F', 7)).toBeNull()
  })

  it('does not read a decimal comma as thousands', () => {
    expect(() => readFixedDecimal('1767225600,5', 7)).toThrow('A comma can only separate thousands')
  })
})
