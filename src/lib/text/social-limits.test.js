import { describe, expect, it } from 'vitest'
import { CHECKED, LIMITS, socialLengths } from './social-limits.js'

describe('LIMITS', () => {
  it('names every limit once, with a network, a place and a number', () => {
    expect(new Set(LIMITS.map(({ id }) => id)).size).toBe(LIMITS.length)
    for (const { id, network, place, limit, counting } of LIMITS) {
      expect(id).toMatch(/^[a-z]+(-[a-z]+)+$/)
      expect(network).not.toBe('')
      expect(place).not.toBe('')
      expect(Number.isInteger(limit) && limit > 0).toBe(true)
      expect([undefined, 'x', 'links']).toContain(counting)
    }
  })

  it('says when it was checked', () => {
    expect(CHECKED).toMatch(/^[A-Z][a-z]+ 20\d\d$/)
  })
})

describe('socialLengths', () => {
  it('counts plain text the same in every way', () => {
    expect(socialLengths('Hello, world!')).toEqual({ plain: 13, links: 13, x: 13 })
    expect(socialLengths('')).toEqual({ plain: 0, links: 0, x: 0 })
  })

  it('counts an accented letter as one, however it is stored', () => {
    expect(socialLengths('cafe' + String.fromCodePoint(0x301))).toEqual({
      plain: 4,
      links: 4,
      x: 4,
    })
  })

  it('counts a link as 23 where the network does', () => {
    const link = 'https://example.com/a/very/long/address?with=parameters'
    expect(socialLengths(`See ${link} and www.example.org`)).toEqual({
      plain: 9 + link.length + 15,
      links: 9 + 23 + 23,
      x: 9 + 23 + 23,
    })
  })

  it('counts every kind of emoji as two on X and as one elsewhere', () => {
    for (const emoji of ['👍', '👍🏽', '👩\u{200d}💻', '🇭🇷', '1\u{fe0f}⃣', '❤\u{fe0f}']) {
      expect(socialLengths(emoji), emoji).toEqual({ plain: 1, links: 1, x: 2 })
    }
  })

  it('counts a sign as an emoji on X only when it is drawn as one', () => {
    expect(socialLengths('©').x).toBe(1)
    expect(socialLengths('©' + String.fromCodePoint(0xfe0f)).x).toBe(2)
    // Signs outside the Latin range count as two either way.
    expect(socialLengths('™ ❤ ∑').x).toBe(8)
  })

  it('counts Chinese, Japanese and Korean characters as two on X', () => {
    expect(socialLengths('漢字かな한글')).toEqual({ plain: 6, links: 6, x: 12 })
  })

  it('counts Cyrillic, Greek, Arabic and common punctuation as one on X', () => {
    expect(socialLengths('привет αβγ مرحبا “–”').x).toBe(20)
  })
})
