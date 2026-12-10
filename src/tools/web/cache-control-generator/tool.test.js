import { describe, expect, it } from 'vitest'
import { readSeconds, spellSeconds } from './tool.js'

describe('Cache-Control times', () => {
  it.each([
    ['3600', 3600],
    ['0', 0],
    ['90 s', 90],
    ['2 secs', 120 / 60],
    ['5min', 300],
    ['1 m', 60],
    ['3 hrs', 10_800],
    ['1 Day', 86_400],
    ['2wk', 1_209_600],
    ['1y', 31_536_000],
    ['2 years', 63_072_000],
    ['0.5 minutes', 30],
  ])('reads %s', (text, seconds) => {
    expect(readSeconds(text, 'max-age')).toBe(seconds)
  })

  it('reads an empty field as nothing, and names the field of a wrong time', () => {
    expect(readSeconds('  ', 'max-age')).toBeNull()
    expect(() => readSeconds(' 1 month ', 's-maxage')).toThrow(
      's-maxage is a time such as 3600 (seconds), 5min, 1h, 30 days or 1 year. “1 month” is not one.',
    )
    expect(() => readSeconds('h', 'max-age')).toThrow('“h” is not one')
    expect(() => readSeconds('0.5', 'max-age')).toThrow('“0.5” is not one')
  })

  it.each([
    [0, '0 seconds'],
    [1, '1 second'],
    [60, '1 minute'],
    [5400, '1 hour and 30 minutes'],
    [604_800, '7 days'],
    [31_536_000, '1 year'],
    [63_072_000 + 86_400 + 3600 + 61, '2 years, 1 day, 1 hour, 1 minute and 1 second'],
  ])('spells %i seconds', (seconds, text) => {
    expect(spellSeconds(seconds)).toBe(text)
  })
})
