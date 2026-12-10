import { describe, expect, it } from 'vitest'
import { cryptoRandom, seededRandom } from '#lib/crypto/random.js'
import { build, drawNames, readDraw } from './tool.js'

const guests = (count) => Array.from({ length: count }, (_, i) => `Guest ${i + 1}`)

describe('secret santa generator', () => {
  it('gives everyone one person to give to, never themselves', () => {
    for (const count of [3, 4, 10, 200]) {
      const names = guests(count)
      const { pairs } = build({ names: names.join('\n'), apart: '' }, cryptoRandom())
      expect(pairs.map((pair) => pair.giver)).toEqual(names)
      expect(pairs.map((pair) => pair.receiver).toSorted()).toEqual(names.toSorted())
      expect(pairs.some((pair) => pair.giver === pair.receiver)).toBe(false)
    }
  })

  it('makes every allowed draw of three about equally often', () => {
    const seen = new Map()
    for (let round = 0; round < 400; round++) {
      const { text } = build({ names: 'A\nB\nC', apart: '' }, cryptoRandom())
      seen.set(text, (seen.get(text) ?? 0) + 1)
    }
    // Three people can draw in two ways: around the circle one way or the other.
    expect(seen.size).toBe(2)
    for (const count of seen.values()) expect(count).toBeGreaterThan(130)
  })

  it('keeps pairs apart in both directions, however the names are written', () => {
    const names = 'Ann\nBen\nCy\nDee\nEd\nFay'
    const apart = 'ann , BEN\nCy,Dee\n\nEd, Fay'
    for (let round = 0; round < 50; round++) {
      const { pairs } = build({ names, apart }, cryptoRandom())
      const drew = (giver) => pairs.find((pair) => pair.giver === giver).receiver
      for (const [a, b] of [
        ['Ann', 'Ben'],
        ['Cy', 'Dee'],
        ['Ed', 'Fay'],
      ]) {
        expect(drew(a)).not.toBe(b)
        expect(drew(b)).not.toBe(a)
      }
    }
  })

  it('finds the only draw there is when shuffling would never hit it', () => {
    // Twelve people in six pairs, where each may draw only their own partner.
    const names = guests(12)
    const apart = []
    for (let a = 0; a < 12; a++) {
      for (let b = a + 1; b < 12; b++) {
        if (Math.floor(a / 2) !== Math.floor(b / 2)) apart.push(`${names[a]}, ${names[b]}`)
      }
    }
    for (const seed of [1, 2, 3]) {
      const { pairs } = build(
        { names: names.join('\n'), apart: apart.join('\n') },
        seededRandom(seed),
      )
      expect(pairs.map((pair) => pair.receiver)).toEqual(
        names.map((_, i) => names[i % 2 === 0 ? i + 1 : i - 1]),
      )
    }
  })

  it('moves an earlier giver to make room for a later one', () => {
    // 3 may give only to 2, and only 2 may give to 3: that leaves 0 and 1 for each other.
    const barred = [new Set([0, 3]), new Set([1, 3]), new Set([2]), new Set([3, 0, 1])]
    for (let seed = 0; seed < 40; seed++) {
      expect(drawNames(barred, seededRandom(seed))).toEqual([1, 0, 3, 2])
    }
  })

  it('says which name or pair it cannot read', () => {
    const names = 'Ann\nBen\nCy'
    expect(() => readDraw(names, 'Ann; Ben')).toThrow(
      'Write each pair as two names with a comma between them; “Ann; Ben” is not.',
    )
    expect(() => readDraw(names, 'Ann, Bob')).toThrow(
      '“Bob” in the pair “Ann, Bob” is not on the list of names.',
    )
    expect(() => readDraw('Ann\nBen\nann', '')).toThrow('“ann” is on the list twice.')
    expect(() => build({ names, apart: 'Ann, Ben\nAnn, Cy' }, seededRandom(1))).toThrow(
      'No draw is possible with these pairs kept apart.',
    )
  })
})
