import { describe, expect, it } from 'vitest'
import { utf8 } from '#lib/binary/bytes.js'
import { adler32 } from './adler32.js'

describe('adler32', () => {
  it.each([
    ['', 0x00000001],
    ['a', 0x00620062],
    ['abc', 0x024d0127],
    ['Wikipedia', 0x11e60398],
    ['The quick brown fox jumps over the lazy dog', 0x5bdc0fda],
  ])('of "%s"', (text, expected) => {
    expect(adler32(utf8(text))).toBe(expected)
  })

  it('reduces the sums in time: a megabyte of the largest byte', () => {
    // 2^20 bytes of 0xff, by the definition with exact numbers.
    let a = 1n
    let b = 0n
    for (let i = 0; i < 2 ** 20; i++) {
      a += 255n
      b += a
    }
    const expected = Number(((b % 65521n) << 16n) | (a % 65521n))
    expect(adler32(new Uint8Array(2 ** 20).fill(0xff))).toBe(expected)
  })

  it('is never negative', () => {
    // The high bit of the result is set here.
    expect(adler32(new Uint8Array(4000).fill(0xff))).toBeGreaterThan(2 ** 31)
  })
})
