import { describe, expect, it } from 'vitest'
import { NANOID_ALPHABETS, randomString, ulid } from './ids.js'
import { seededRandom } from './random.js'

describe('randomString', () => {
  it('picks every character from the alphabet', () => {
    const text = randomString(seededRandom(1), 'ab', 200)
    expect(text).toMatch(/^[ab]{200}$/)
    expect(text).toContain('a')
    expect(text).toContain('b')
    expect(randomString(seededRandom(1), '👍🏽', 2)).toMatch(/^(\u{1F44D}|\u{1F3FD}){2}$/u)
  })

  it('needs something to pick from', () => {
    expect(() => randomString(seededRandom(1), '', 5)).toThrow('Choose at least one character')
  })
})

describe('ulid', () => {
  it('starts with the time and ends with 80 random bits', () => {
    // The time part of the ULID specification's example, 01ARZ3NDEKTSV4RRFFQ69G5FAV.
    const id = ulid(seededRandom(1), new Date(1469918176385))
    expect(id).toMatch(/^01ARYZ6S41[0-9A-HJKMNP-TV-Z]{16}$/)
    expect(ulid(seededRandom(1), new Date(0))).toMatch(/^0{10}/)
    expect(ulid(seededRandom(1), new Date(2 ** 48 - 1))).toMatch(/^7Z{9}/)
  })

  it('sorts by time', () => {
    const earlier = ulid(seededRandom(9), new Date('2026-01-01T00:00:00Z'))
    const later = ulid(seededRandom(1), new Date('2026-01-01T00:00:00.001Z'))
    expect(earlier < later).toBe(true)
  })
})

describe('NANOID_ALPHABETS', () => {
  it('has no character twice in any alphabet', () => {
    for (const alphabet of Object.values(NANOID_ALPHABETS)) {
      expect(new Set(alphabet).size).toBe(alphabet.length)
    }
    expect(NANOID_ALPHABETS.urlSafe).toHaveLength(64)
  })
})
