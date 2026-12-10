import { describe, expect, it } from 'vitest'
import { cryptoRandom } from '#lib/crypto/random.js'
import { defaultValues } from '#toolkit/fields.js'
import { build, fields } from './tool.js'

const defaults = defaultValues(fields)
const make = (values) => build({ ...defaults, ...values }, cryptoRandom())

describe('bingo card generator', () => {
  it('keeps each number under its letter, and no number twice on a card', () => {
    const { cards } = make({ cards: 40, free: false })
    expect(cards).toHaveLength(40)
    for (const card of cards) {
      const numbers = card.flat().map(Number)
      expect(new Set(numbers).size).toBe(25)
      card.forEach((row) =>
        row.forEach((square, column) => {
          expect(Number(square)).toBeGreaterThanOrEqual(column * 15 + 1)
          expect(Number(square)).toBeLessThanOrEqual(column * 15 + 15)
        }),
      )
    }
    // Forty cards are not forty copies of one.
    expect(new Set(cards.map((card) => card.flat().join())).size).toBe(40)
  })

  it('puts the free square in the middle and nowhere else', () => {
    const words = Array.from({ length: 30 }, (_, i) => `word ${i}`).join('\n')
    for (const card of [...make({}).cards, ...make({ kind: 'words', words }).cards]) {
      expect(card[2][2]).toBe('FREE')
      expect(card.flat().filter((square) => square === 'FREE')).toHaveLength(1)
      expect(new Set(card.flat()).size).toBe(25)
    }
  })

  it('draws each card from the whole list of words', () => {
    const words = Array.from({ length: 60 }, (_, i) => `word ${i}`)
    const { cards, header } = make({ kind: 'words', words: words.join('\n'), cards: 40 })
    expect(header).toBeNull()
    const used = new Set(cards.flatMap((card) => card.flat()))
    expect(used.size).toBe(61)
    for (const word of words) expect(used).toContain(word)
  })
})
