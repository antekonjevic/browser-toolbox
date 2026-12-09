import { describe, expect, it } from 'vitest'
import { arithmeticSequence, geometricSequence } from './sequences.js'

describe('arithmeticSequence', () => {
  it('adds the difference each time', () => {
    expect(arithmeticSequence({ first: 2, difference: 3, terms: 5, separator: 'comma' })).toBe(
      '2, 5, 8, 11, 14',
    )
    expect(arithmeticSequence({ first: 10, difference: -4, terms: 4, separator: 'space' })).toBe(
      '10 6 2 -2',
    )
    expect(arithmeticSequence({ first: 7, difference: 0, terms: 2, separator: 'line' })).toBe(
      '7\n7',
    )
  })

  it('writes decimal steps without binary noise', () => {
    expect(arithmeticSequence({ first: 0, difference: 0.1, terms: 4, separator: 'comma' })).toBe(
      '0, 0.1, 0.2, 0.3',
    )
  })

  it('reports a term that overflows', () => {
    expect(() =>
      arithmeticSequence({ first: 1e308, difference: 1e308, terms: 3, separator: 'comma' }),
    ).toThrow('Term 2 is too large to show.')
  })
})

describe('geometricSequence', () => {
  it('multiplies by the ratio each time', () => {
    expect(geometricSequence({ first: 3, ratio: 2, terms: 5, separator: 'comma' })).toBe(
      '3, 6, 12, 24, 48',
    )
    expect(geometricSequence({ first: 1, ratio: -0.5, terms: 4, separator: 'comma' })).toBe(
      '1, -0.5, 0.25, -0.125',
    )
    expect(geometricSequence({ first: 1, ratio: 1.1, terms: 3, separator: 'comma' })).toBe(
      '1, 1.1, 1.21',
    )
    expect(geometricSequence({ first: 5, ratio: 0, terms: 3, separator: 'comma' })).toBe('5, 0, 0')
  })

  it('reports a term that overflows', () => {
    expect(() =>
      geometricSequence({ first: 1, ratio: 10, terms: 400, separator: 'comma' }),
    ).toThrow('Term 310 is too large to show. Ask for fewer terms.')
  })
})
