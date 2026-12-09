import { describe, expect, it } from 'vitest'
import { markParts } from './mark-parts.js'

describe('markParts', () => {
  it('cuts a text into marked and plain parts', () => {
    const found = [
      { from: 4, to: 7, mark: 'One' },
      { from: 12, to: 15, mark: 'Two' },
    ]
    expect(markParts('The cat and the dog.', found)).toEqual([
      { text: 'The ' },
      { text: 'cat', mark: 'One' },
      { text: ' and ' },
      { text: 'the', mark: 'Two' },
      { text: ' dog.' },
    ])
  })

  it('handles marks at both ends and next to each other', () => {
    const found = [
      { from: 0, to: 1, mark: 'A' },
      { from: 1, to: 2, mark: 'B' },
      { from: 3, to: 4, mark: 'C' },
    ]
    expect(markParts('abcd', found)).toEqual([
      { text: 'a', mark: 'A' },
      { text: 'b', mark: 'B' },
      { text: 'c' },
      { text: 'd', mark: 'C' },
    ])
  })

  it('gives the whole text when nothing is marked, and nothing for no text', () => {
    expect(markParts('plain', [])).toEqual([{ text: 'plain' }])
    expect(markParts('', [])).toEqual([])
  })
})
