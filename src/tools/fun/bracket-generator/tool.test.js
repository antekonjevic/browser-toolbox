import { describe, expect, it } from 'vitest'
import { cryptoRandom } from '#lib/crypto/random.js'
import { again, build, makeRounds, seedOrder } from './tool.js'

const players = (count) => Array.from({ length: count }, (_, i) => `P${i + 1}`)

describe('bracket generator', () => {
  it('places the seeds so that the best meet as late as they can', () => {
    expect(seedOrder(2)).toEqual([1, 2])
    expect(seedOrder(4)).toEqual([1, 4, 2, 3])
    expect(seedOrder(8)).toEqual([1, 8, 4, 5, 2, 7, 3, 6])
    const order = seedOrder(32)
    expect(order.toSorted((a, b) => a - b)).toEqual(Array.from({ length: 32 }, (_, i) => i + 1))
    // In every first-round match the two seeds add up to 33; 1 and 2 are in opposite halves.
    for (let i = 0; i < 32; i += 2) expect(order[i] + order[i + 1]).toBe(33)
    expect(order.indexOf(1) < 16).not.toBe(order.indexOf(2) < 16)
  })

  it.each(Array.from({ length: 31 }, (_, i) => i + 2))(
    'gives %i players one place each, and byes to the first of the list',
    (count) => {
      const rounds = makeRounds(players(count))
      const [first, second] = rounds
      const size = first.matches.length * 2
      expect(size).toBeGreaterThanOrEqual(count)
      expect(size / 2).toBeLessThan(count)
      // Rounds halve down to the final.
      expect(rounds.map((round) => round.matches.length)).toEqual(
        Array.from({ length: Math.log2(size) }, (_, i) => size / 2 ** (i + 1)),
      )
      expect(rounds.at(-1).name).toBe('Final')

      const named = first.matches.flat().filter((place) => place !== null)
      expect(named.toSorted()).toEqual(players(count).toSorted())
      const byes = first.matches.filter((match) => match[1] === null).map((match) => match[0])
      expect(byes.toSorted()).toEqual(players(size - count).toSorted())
      // Nobody is ever second in a match against nobody, and a bye is in the next round.
      expect(first.matches.every((match) => match[0] !== null)).toBe(true)
      if (second) {
        expect(second.matches.flat().filter(Boolean).toSorted()).toEqual(byes.toSorted())
      }
      for (const round of rounds.slice(2)) {
        expect(round.matches.flat().every((place) => place === '')).toBe(true)
      }
    },
  )

  it('names the rounds by what is left', () => {
    expect(makeRounds(players(32)).map((round) => round.name)).toEqual([
      'Round of 32',
      'Round of 16',
      'Quarterfinals',
      'Semifinals',
      'Final',
    ])
  })

  it('draws the players at random, or keeps them as listed', () => {
    const names = players(16).join('\n')
    const firstRound = (order) =>
      build({ names, order, title: '' }, cryptoRandom()).rounds[0].matches.flat().join()
    expect(firstRound('seeded')).toBe(firstRound('seeded'))
    expect(firstRound('seeded')).toMatch(/^P1,P16,P8,P9,/)
    expect(new Set(Array.from({ length: 5 }, () => firstRound('random'))).size).toBe(5)
    expect(again({ order: 'random' })).toBe('Draw again')
    expect(again({ order: 'seeded' })).toBe(false)
  })

  it('numbers the matches through the rounds in its text', () => {
    const { text, byes } = build({ names: players(9).join('\n'), order: 'seeded', title: '' })
    expect(byes).toBe(7)
    expect(text.split('\n\n').map((round) => round.split('\n'))).toEqual([
      [
        'Round of 16',
        '1. P1 (bye)',
        '2. P8 vs P9',
        '3. P4 (bye)',
        '4. P5 (bye)',
        '5. P2 (bye)',
        '6. P7 (bye)',
        '7. P3 (bye)',
        '8. P6 (bye)',
      ],
      ['Quarterfinals', '9. P1 vs Winner of 2', '10. P4 vs P5', '11. P2 vs P7', '12. P3 vs P6'],
      ['Semifinals', '13. Winner of 9 vs Winner of 10', '14. Winner of 11 vs Winner of 12'],
      ['Final', '15. Winner of 13 vs Winner of 14'],
    ])
  })
})
