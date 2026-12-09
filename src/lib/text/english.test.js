import { describe, expect, it } from 'vitest'
import { STOP_WORDS, WORD, syllables, words } from './english.js'

describe('words', () => {
  it('finds words with apostrophes and hyphens inside them', () => {
    expect(words("Don’t over-think it, it's 2026!")).toEqual([
      "don't",
      'over-think',
      'it',
      "it's",
      '2026',
    ])
  })

  it('leaves quotes and dashes around words out', () => {
    expect(words("'quoted' - and -dashed-")).toEqual(['quoted', 'and', 'dashed'])
  })

  it('reads words in any alphabet', () => {
    expect(words('Größe café 漢字 привет')).toEqual(['größe', 'café', '漢字', 'привет'])
    expect(words('… — !')).toEqual([])
  })

  it('shares its pattern, which finds every word of a text', () => {
    expect('one two'.match(WORD)).toEqual(['one', 'two'])
  })
})

describe('STOP_WORDS', () => {
  it('holds the common words in lowercase, contractions included', () => {
    for (const word of ['the', 'and', 'of', "don't", "it's", 'i'])
      expect(STOP_WORDS.has(word)).toBe(true)
    for (const word of ['moon', 'choose', 'The', '']) expect(STOP_WORDS.has(word)).toBe(false)
  })
})

describe('syllables', () => {
  it.each([
    ['cat', 1],
    ['the', 1],
    ['a', 1],
    ['water', 2],
    ['table', 2],
    ['wonderful', 3],
    ['banana', 3],
    ['readability', 5],
    ['make', 1],
    ['makes', 1],
    ['jumped', 1],
    ['yellow', 2],
    ['rhythm', 1],
    ["don't", 1],
    ['Nobody', 3],
  ])('%s has %i', (word, count) => {
    expect(syllables(word)).toBe(count)
  })

  it('counts at least one for a word without vowels', () => {
    expect(syllables('hmmm')).toBe(1)
    expect(syllables('2026')).toBe(1)
  })
})
