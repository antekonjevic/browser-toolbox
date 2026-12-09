import { describe, expect, it } from 'vitest'
import { countText } from './tool.js'

describe('countText', () => {
  it('counts nothing in empty text', () => {
    expect(countText('')).toEqual({
      words: 0,
      characters: 0,
      charactersWithoutSpaces: 0,
      sentences: 0,
      lines: 0,
      readingMinutes: 0,
    })
  })

  it('counts words, sentences and lines', () => {
    expect(countText('Hello, world! How are you?\nFine.')).toEqual({
      words: 6,
      characters: 32,
      charactersWithoutSpaces: 27,
      sentences: 3,
      lines: 2,
      readingMinutes: 1,
    })
  })

  it('counts what people see as one character as one', () => {
    const counts = countText('👍🏽 café')
    expect(counts.characters).toBe(6)
    expect(counts.charactersWithoutSpaces).toBe(5)
    expect(counts.words).toBe(1)
  })

  it('counts words in text without spaces', () => {
    expect(countText('我喜欢读书').words).toBeGreaterThan(1)
  })

  it('accepts every kind of line break', () => {
    expect(countText('a\r\nb\rc\nd').lines).toBe(4)
  })

  it('does not count a line break at the end as a new line', () => {
    expect(countText('a\nb\n').lines).toBe(2)
    expect(countText('a\r\n').lines).toBe(1)
    expect(countText('a\n\n').lines).toBe(2)
    expect(countText('\n').lines).toBe(1)
  })

  it('rounds reading time up', () => {
    expect(countText('word '.repeat(239)).readingMinutes).toBe(2)
  })
})
