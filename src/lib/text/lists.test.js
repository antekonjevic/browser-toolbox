import { describe, expect, it } from 'vitest'
import { seededRandom } from '#lib/crypto/random.js'
import { listItems, pick, shuffle, teams } from './lists.js'

const letters = ['a', 'b', 'c', 'd', 'e', 'f', 'g']

describe('listItems', () => {
  it('reads one item per line, skipping blank lines', () => {
    expect(listItems(' a \r\n\r\nb\rc\n  \n')).toEqual(['a', 'b', 'c'])
    expect(listItems('')).toEqual([])
  })
})

describe('shuffle', () => {
  it('keeps every item and leaves the original alone', () => {
    const shuffled = shuffle(letters, seededRandom(1))
    expect(shuffled).not.toEqual(letters)
    expect([...shuffled].sort()).toEqual(letters)
    expect(shuffle([], seededRandom(1))).toEqual([])
  })

  it('reaches every order of three items', () => {
    const random = seededRandom(2)
    const orders = new Set()
    for (let i = 0; i < 200; i++) orders.add(shuffle(['a', 'b', 'c'], random).join(''))
    expect(orders.size).toBe(6)
  })
})

describe('pick', () => {
  it('picks without repeats by default', () => {
    const picked = pick(letters, 7, seededRandom(1))
    expect([...picked].sort()).toEqual(letters)
    expect(pick(letters, 2, seededRandom(1))).toHaveLength(2)
  })

  it('can pick the same item twice when repeats are allowed', () => {
    expect(pick(['a'], 3, seededRandom(1), true)).toEqual(['a', 'a', 'a'])
  })

  it('explains what it cannot do', () => {
    expect(() => pick([], 1, seededRandom(1))).toThrow('Enter at least one item')
    expect(() => pick(['a', 'b'], 3, seededRandom(1))).toThrow(
      'The list has 2 items, so 3 cannot be picked without repeats.',
    )
    expect(() => pick(['a'], 2, seededRandom(1))).toThrow('The list has 1 item,')
  })
})

describe('teams', () => {
  it('deals everyone into teams whose sizes differ by at most one', () => {
    const result = teams(letters, 3, seededRandom(1))
    expect(result.map((team) => team.length)).toEqual([3, 2, 2])
    expect(result.flat().sort()).toEqual(letters)
  })

  it('needs a name for every team', () => {
    expect(() => teams(['a', 'b'], 3, seededRandom(1))).toThrow(
      '3 teams need at least 3 names; the list has 2.',
    )
  })
})
