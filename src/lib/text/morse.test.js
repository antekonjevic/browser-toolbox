import { describe, expect, it } from 'vitest'
import { fromMorse, toMorse } from './morse.js'
import { ToolError } from '#toolkit/tool-error.js'

describe('toMorse', () => {
  it('separates letters with spaces and words with a slash', () => {
    expect(toMorse('SOS help')).toBe('... --- ... / .... . .-.. .--.')
    expect(toMorse('  ')).toBe('')
  })

  it('names characters it cannot send', () => {
    expect(() => toMorse('a#b#é')).toThrow('Morse code has no symbol for “#”, “É”.')
  })
})

describe('fromMorse', () => {
  it('reads words separated in different ways', () => {
    expect(fromMorse('... --- ... / .... ..')).toBe('SOS HI')
    expect(fromMorse('... --- ...   .... ..')).toBe('SOS HI')
    expect(fromMorse('...|.... ..')).toBe('S HI')
    expect(fromMorse('···  −−−\n· ')).toBe('SO E')
    expect(fromMorse('')).toBe('')
  })

  it('rejects unknown codes', () => {
    expect(() => fromMorse('........')).toThrow(ToolError)
  })

  it('round-trips every symbol', () => {
    const text = 'THE QUICK BROWN FOX 0123456789 .,?\'!/()&:;=+-_"$@'
    expect(fromMorse(toMorse(text))).toBe(text)
  })
})
