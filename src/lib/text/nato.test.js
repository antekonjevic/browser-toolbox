import { describe, expect, it } from 'vitest'
import { fromNato, toNato } from './nato.js'
import { ToolError } from '#toolkit/tool-error.js'

describe('toNato', () => {
  it('spells letters and digits, and keeps other characters', () => {
    expect(toNato('Hi 42!')).toBe('Hotel India / Four Two !')
    expect(toNato('')).toBe('')
  })
})

describe('fromNato', () => {
  it('reads code words in any case and common spellings', () => {
    expect(fromNato('Hotel India / Four Two !')).toBe('HI 42!')
    expect(fromNato('alpha, JULIET xray niner')).toBe('AJX9')
    expect(fromNato('Alfa\nBravo')).toBe('A B')
  })

  it('rejects unknown words', () => {
    expect(() => fromNato('Hotel Banana')).toThrow(ToolError)
  })

  it('round-trips the whole alphabet', () => {
    const text = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ 0123456789'
    expect(fromNato(toNato(text))).toBe(text)
  })
})
