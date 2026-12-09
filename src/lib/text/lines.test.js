import { describe, expect, it } from 'vitest'
import { eachLine, graphemes, mapLines, SKIP_EMPTY_FIELD, splitLines } from './lines.js'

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

  it('changes every line that has text, trimmed, and keeps blank lines', () => {
    expect(eachLine('  a \r\n\n b\n   \n', (line) => line.toUpperCase())).toBe('A\n\nB\n\n')
    expect(eachLine('', () => 'never')).toBe('')
  })

  it('names the line an error is on, when there are several', () => {
    const change = (line) => {
      if (line === 'bad') throw new Error('No good.')
      return line
    }
    expect(() => eachLine('ok\n\nbad', change)).toThrow('Line 3: No good.')
    expect(() => eachLine('bad', change)).toThrow(/^No good\.$/)
  })

  it('offers the switch for empty lines', () => {
    expect(SKIP_EMPTY_FIELD).toMatchObject({ id: 'skipEmpty', type: 'switch', default: true })
  })
})
