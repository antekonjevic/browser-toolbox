import { describe, expect, it } from 'vitest'
import { allShifts, caesarDecode, caesarEncode, rot13 } from './caesar.js'

describe('Caesar cipher', () => {
  it('shifts letters and keeps everything else', () => {
    expect(caesarEncode('Hello, World! xyz', 3)).toBe('Khoor, Zruog! abc')
    expect(caesarDecode('Khoor, Zruog! abc', 3)).toBe('Hello, World! xyz')
    expect(caesarEncode('abc', -1)).toBe('zab')
    expect(caesarEncode('é1', 5)).toBe('é1')
  })

  it('ROT13 is its own inverse', () => {
    expect(rot13('Hello')).toBe('Uryyb')
    expect(rot13(rot13('Why did the chicken?'))).toBe('Why did the chicken?')
  })

  it('lists every shift', () => {
    const lines = allShifts('Khoor').split('\n')
    expect(lines).toHaveLength(25)
    expect(lines[2]).toBe(' 3: Hello')
    expect(lines[24]).toBe('25: Lipps')
  })
})
