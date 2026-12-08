import { describe, expect, it } from 'vitest'
import { escapeUnicode, unescapeUnicode } from './unicode-escape.js'

const text = 'café 👍'

describe('escapeUnicode', () => {
  it.each([
    ['js', 'caf\\u00E9 \\uD83D\\uDC4D'],
    ['braces', 'caf\\u{E9} \\u{1F44D}'],
    ['python', 'caf\\u00E9 \\U0001F44D'],
    ['css', 'caf\\0000E9 \\01F44D'],
    ['codepoint', 'U+0063 U+0061 U+0066 U+00E9 U+0020 U+1F44D'],
  ])('writes %s style', (style, escaped) => {
    expect(escapeUnicode(text, { style })).toBe(escaped)
  })

  it('escapes ASCII too on request, and control characters always', () => {
    expect(escapeUnicode('a', { all: true })).toBe('\\u0061')
    expect(escapeUnicode('a\n')).toBe('a\\u000A')
  })
})

describe('unescapeUnicode', () => {
  it('reads every style', () => {
    for (const style of ['js', 'braces', 'python', 'codepoint']) {
      expect(unescapeUnicode(escapeUnicode(text, { style })).replaceAll(' ', '')).toBe(
        text.replaceAll(' ', ''),
      )
    }
    expect(unescapeUnicode('\\x41\\u{1f44d}')).toBe('A👍')
  })

  it('leaves other escapes and out-of-range values alone', () => {
    expect(unescapeUnicode('a\\nb \\u{110000} \\uZZZZ')).toBe('a\\nb \\u{110000} \\uZZZZ')
  })
})
