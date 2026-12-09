import { describe, expect, it } from 'vitest'
import { seededRandom } from '#lib/crypto/random.js'
import { loremParagraph, loremSentence, loremWords } from './lorem.js'

describe('lorem ipsum', () => {
  it('gives the number of words asked for', () => {
    expect(loremWords(seededRandom(1), 3)).toHaveLength(3)
    expect(loremWords(seededRandom(1), 3, true)).toEqual(['lorem', 'ipsum', 'dolor'])
    expect(loremWords(seededRandom(1), 12, true).slice(0, 8).join(' ')).toBe(
      'lorem ipsum dolor sit amet consectetur adipiscing elit',
    )
  })

  it('writes sentences of 6 to 14 words, some with a comma', () => {
    const random = seededRandom(7)
    const sentences = Array.from({ length: 200 }, () => loremSentence(random))
    for (const sentence of sentences) {
      expect(sentence).toMatch(/^[A-Z][a-z]+,?( [a-z]+,?){5,13}\.$/)
    }
    expect(sentences.some((sentence) => sentence.includes(','))).toBe(true)
    expect(sentences.some((sentence) => !sentence.includes(','))).toBe(true)
  })

  it('starts the classic way when asked', () => {
    expect(loremSentence(seededRandom(1), true)).toMatch(/^Lorem ipsum dolor sit amet, consectetur/)
    const paragraph = loremParagraph(seededRandom(1), true)
    expect(paragraph).toMatch(/^Lorem ipsum dolor sit amet, /)
    expect(paragraph.match(/Lorem/g)).toHaveLength(1)
  })

  it('writes paragraphs of 3 to 7 sentences', () => {
    const random = seededRandom(3)
    for (let i = 0; i < 50; i++) {
      const count = loremParagraph(random).split('. ').length
      expect(count).toBeGreaterThanOrEqual(3)
      expect(count).toBeLessThanOrEqual(7)
    }
  })
})
