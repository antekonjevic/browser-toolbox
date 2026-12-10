import { describe, expect, it } from 'vitest'
import { ToolError } from '#toolkit/tool-error.js'
import { LIST_HINT, MOST_NUMBERS, WHOLE_HINT, readNumbers, shown } from './number-list.js'

describe('readNumbers', () => {
  it.each([
    ['1 2 3', [1, 2, 3]],
    ['1, 2, 3', [1, 2, 3]],
    ['12,18,24', [12, 18, 24]],
    ['1\n2\r\n3\n', [1, 2, 3]],
    ['1; 2;3', [1, 2, 3]],
    ['  1.5\t-2  +3 ', [1.5, -2, 3]],
    ['.5 5. 1e3 2.5E-1', [0.5, 5, 1000, 0.25]],
    ['\u{2212}4', [-4]],
    ['1,', [1]],
    ['1,5', [1, 5]],
  ])('reads %j', (text, numbers) => {
    expect(readNumbers(text)).toEqual(numbers)
  })

  it.each([
    ['1,5 2,5', '\u{201c}1,5\u{201d} is unclear'],
    ['1,234\n5,678', '\u{201c}1,234\u{201d} is unclear'],
    ['12,18, 24', '\u{201c}12,18,\u{201d} is unclear'],
    ['3; 1.234,56', '\u{201c}1.234,56\u{201d} is unclear'],
  ])('does not guess at the commas of %j', (text, message) => {
    expect(() => readNumbers(text)).toThrow(ToolError)
    expect(() => readNumbers(text)).toThrow(message)
  })

  it.each([
    ['1 two 3', '\u{201c}two\u{201d} is not a number.'],
    ['1.2.3', '\u{201c}1.2.3\u{201d} is not a number.'],
    ['1e999', '\u{201c}1e999\u{201d} is not a number.'],
    ['--1', '\u{201c}--1\u{201d} is not a number.'],
    ['', 'Enter at least one number.'],
    [' , ', 'Enter at least one number.'],
  ])('refuses %j', (text, message) => {
    expect(() => readNumbers(text)).toThrow(ToolError)
    expect(() => readNumbers(text)).toThrow(message)
  })

  it('asks for as many numbers as are needed', () => {
    expect(() => readNumbers('5', { fewest: 2 })).toThrow('Enter 2 numbers or more.')
    expect(readNumbers('5 6', { fewest: 2 })).toEqual([5, 6])
  })

  it('has a limit', () => {
    expect(readNumbers('1 '.repeat(MOST_NUMBERS))).toHaveLength(MOST_NUMBERS)
    expect(() => readNumbers('1 '.repeat(MOST_NUMBERS + 1))).toThrow('more than 100,000 numbers')
  })

  it('reads whole numbers of any size', () => {
    expect(readNumbers('12, -18 +24', { whole: true })).toEqual([12n, -18n, 24n])
    expect(readNumbers('123456789012345678901234567890', { whole: true })).toEqual([
      123456789012345678901234567890n,
    ])
    expect(() => readNumbers('1.5', { whole: true })).toThrow(
      '\u{201c}1.5\u{201d} is not a whole number.',
    )
    expect(() => readNumbers('1e3', { whole: true })).toThrow('is not a whole number.')
    expect(() => readNumbers('x', { whole: true })).toThrow('\u{201c}x\u{201d} is not a number.')
  })

  it('has a hint to show', () => {
    expect(LIST_HINT).toMatch(/decimals with a point/)
    expect(WHOLE_HINT).toMatch(/whole numbers/)
  })
})

describe('shown', () => {
  it('is a number while that is exact', () => {
    expect(shown(42n)).toBe(42)
    expect(shown(-9007199254740991n)).toBe(-9007199254740991)
    expect(shown(9007199254740992n)).toBe('9007199254740992')
    expect(shown(-9007199254740992n)).toBe('-9007199254740992')
  })
})
