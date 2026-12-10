import { describe, expect, it } from 'vitest'
import { COMMA_RULE, commasFit } from './grouping.js'

describe('commasFit', () => {
  it.each([
    '1234',
    '12.5',
    '1,234',
    '12,345.67',
    '1,234,567',
    '-1,000',
    '$1,234.56',
    '12,34,567',
    '1,00,000.50',
    '1 234 567',
    '1.5 x 10^3',
    '1,234 and 5,678',
    '',
  ])('passes %s', (text) => {
    expect(commasFit(text)).toBe(true)
  })

  it.each([
    '1,5',
    '12,50',
    '1,23',
    '1,2345',
    '1234,567',
    '1.234,56',
    '1.234,567',
    '1 234,50',
    '1 234,500',
    "1'234,500",
    '1,234,',
    ',5',
    '1,,234',
    '1,234.5.6',
    '0,5e3',
    '1,234 or 12,5',
  ])('does not pass %s', (text) => {
    expect(commasFit(text)).toBe(false)
  })

  it('has a rule to show', () => {
    expect(COMMA_RULE).toMatch(/decimals with a point/)
  })
})
