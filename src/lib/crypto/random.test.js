import { describe, expect, it, vi } from 'vitest'
import { cryptoRandom, randomFromBytes, seededRandom } from './random.js'

describe('seededRandom', () => {
  it('gives the same bytes for the same seed', () => {
    expect(seededRandom(1).bytes(8)).toEqual(seededRandom(1).bytes(8))
    expect(seededRandom(1).bytes(8)).not.toEqual(seededRandom(2).bytes(8))
  })

  it('spreads integers over the whole range', () => {
    const random = seededRandom(7)
    const counts = [0, 0, 0, 0, 0, 0]
    for (let i = 0; i < 6000; i++) counts[random.int(6)]++
    for (const count of counts) expect(count).toBeGreaterThan(850)
  })
})

describe('int', () => {
  it('rejects values that would be biased instead of using modulo', () => {
    // 2^32 % 3 = 1, so the top value 0xffffffff must be skipped.
    const words = [
      [0xff, 0xff, 0xff, 0xff],
      [0, 0, 0, 5],
    ]
    const random = randomFromBytes((bytes) => bytes.set(words.shift()))
    expect(random.int(3)).toBe(2)
    expect(words).toEqual([])
  })

  it.each([0, -1, 1.5, 2 ** 32 + 1, NaN])('rejects max = %d', (max) => {
    expect(() => seededRandom(1).int(max)).toThrow(RangeError)
  })

  it('accepts the full 32-bit range', () => {
    expect(seededRandom(1).int(2 ** 32)).toBeLessThan(2 ** 32)
    expect(seededRandom(1).int(1)).toBe(0)
  })
})

describe('cryptoRandom', () => {
  it('fills large requests in pieces of at most 65,536 bytes', () => {
    const spy = vi.spyOn(crypto, 'getRandomValues')
    const bytes = cryptoRandom().bytes(70000)
    expect(bytes).toHaveLength(70000)
    expect(spy.mock.calls.map(([array]) => array.length)).toEqual([65536, 4464])
    spy.mockRestore()
  })

  it('gives integers in range', () => {
    const random = cryptoRandom()
    for (let i = 0; i < 100; i++) expect(random.int(10)).toBeLessThan(10)
  })
})
