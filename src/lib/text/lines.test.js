import { describe, expect, it } from 'vitest'
import { graphemes, mapLines, SKIP_EMPTY_FIELD, splitLines } from './lines.js'

describe('lines', () => {
  it('splits at every kind of line ending', () => {
    expect(splitLines('a\nb\r\nc\rd')).toEqual(['a', 'b', 'c', 'd'])
    expect(splitLines('')).toEqual([''])
    expect(splitLines('a\n')).toEqual(['a', ''])
  })

  it('changes each line and joins them with a line feed', () => {
    expect(mapLines('a\r\nb\n', (line, index) => `${index}:${line}`)).toBe('0:a\n1:b\n2:')
  })

  it('counts characters as a reader does', () => {
    expect(graphemes('añ👍🏽👨\u{200d}👩\u{200d}👧')).toEqual([
      'a',
      'ñ',
      '👍🏽',
      '👨\u{200d}👩\u{200d}👧',
    ])
    expect(graphemes('')).toEqual([])
  })

  it('offers the switch for empty lines', () => {
    expect(SKIP_EMPTY_FIELD).toMatchObject({ id: 'skipEmpty', type: 'switch', default: true })
  })
})
