import { describe, expect, it } from 'vitest'
import { frequencyTable, ranked, tally } from './frequency.js'

describe('tally', () => {
  it('counts items in the order they first appear', () => {
    expect([...tally(['b', 'a', 'b', 'c', 'b'])]).toEqual([
      ['b', 3],
      ['a', 1],
      ['c', 1],
    ])
    expect(tally([]).size).toBe(0)
  })
})

describe('ranked', () => {
  const counts = tally(['pear', 'Apple', 'pear', 'item 10', 'item 2', 'fig', 'fig'])

  it('puts the most frequent first and keeps ties in order of appearance', () => {
    expect(ranked(counts).map(([item]) => item)).toEqual([
      'pear',
      'fig',
      'Apple',
      'item 10',
      'item 2',
    ])
  })

  it('sorts by name without minding capitals, numbers by value', () => {
    expect(ranked(counts, 'name').map(([item]) => item)).toEqual([
      'Apple',
      'fig',
      'item 2',
      'item 10',
      'pear',
    ])
  })
})

describe('frequencyTable', () => {
  const counts = tally(['the', 'cat', 'the', 'the'])

  it('writes one line per item', () => {
    expect(frequencyTable(counts, { order: 'count', format: 'text', percent: false })).toBe(
      'the: 3\ncat: 1',
    )
  })

  it('adds the share of the total on request', () => {
    expect(frequencyTable(counts, { order: 'name', format: 'text', percent: true })).toBe(
      'cat: 1 (25.0%)\nthe: 3 (75.0%)',
    )
  })

  it('writes tab-separated columns for a spreadsheet', () => {
    expect(frequencyTable(counts, { order: 'count', format: 'tsv', percent: false })).toBe(
      'the\t3\ncat\t1',
    )
    expect(frequencyTable(counts, { order: 'count', format: 'tsv', percent: true })).toBe(
      'the\t3\t75.0%\ncat\t1\t25.0%',
    )
  })
})
