import { describe, expect, it } from 'vitest'
import { ToolError } from '#toolkit/tool-error.js'
import {
  add,
  divide,
  fraction,
  fractionText,
  mixedText,
  multiply,
  readFraction,
  repeating,
  subtract,
  toNumber,
} from './fractions.js'

const read = (text) => fractionText(readFraction(text))

describe('fraction', () => {
  it('is kept in lowest terms with the sign on top', () => {
    expect(fraction(6n, 8n)).toEqual({ top: 3n, bottom: 4n })
    expect(fraction(6n, -8n)).toEqual({ top: -3n, bottom: 4n })
    expect(fraction(-6n, -8n)).toEqual({ top: 3n, bottom: 4n })
    expect(fraction(0n, 5n)).toEqual({ top: 0n, bottom: 1n })
    expect(fraction(7n)).toEqual({ top: 7n, bottom: 1n })
    expect(() => fraction(1n, 0n)).toThrow(ToolError)
  })
})

describe('readFraction', () => {
  it.each([
    ['3/4', '3/4'],
    [' 6 / 8 ', '3/4'],
    ['-3/4', '-3/4'],
    ['3/-4', '-3/4'],
    ['-3/-4', '3/4'],
    ['+3/+4', '3/4'],
    ['\u{2212}1/2', '-1/2'],
    ['1 1/2', '3/2'],
    ['-2 3/4', '-11/4'],
    ['+1 1/2', '3/2'],
    ['5', '5'],
    ['-5', '-5'],
    ['0.75', '3/4'],
    ['-0.5', '-1/2'],
    ['.5', '1/2'],
    ['2.', '2'],
    ['1.25', '5/4'],
    ['0', '0'],
    ['0/7', '0'],
    ['3\u{2044}4', '3/4'],
    ['3 \u{f7} 4', '3/4'],
  ])('reads %j as %s', (text, expected) => {
    expect(read(text)).toBe(expected)
  })

  it.each([
    ['', 'That is empty. Write it as 3/4, 1 1/2 or 0.75.'],
    ['abc', '\u{201c}abc\u{201d} is not a fraction.'],
    ['1/2/3', 'is not a fraction'],
    ['1.5/2', 'is not a fraction'],
    ['1 2', 'is not a fraction'],
    ['.', 'is not a fraction'],
    ['-', 'is not a fraction'],
    ['1 -1/2', 'is not a fraction'],
    ['3/0', 'That has 0 below the line.'],
    ['1 1/0', 'That has 0 below the line.'],
    ['1'.repeat(31), 'That has more than 30 digits.'],
  ])('refuses %j', (text, message) => {
    expect(() => readFraction(text)).toThrow(ToolError)
    expect(() => readFraction(text)).toThrow(message)
  })

  it('names the field', () => {
    expect(() => readFraction('', 'The first fraction')).toThrow('The first fraction is empty.')
    expect(() => readFraction('1/0', 'The second fraction')).toThrow(
      'The second fraction has 0 below the line.',
    )
  })
})

describe('the four operations', () => {
  const half = fraction(1n, 2n)
  const third = fraction(1n, 3n)

  it('adds, subtracts, multiplies and divides', () => {
    expect(fractionText(add(half, third))).toBe('5/6')
    expect(fractionText(subtract(half, third))).toBe('1/6')
    expect(fractionText(subtract(third, half))).toBe('-1/6')
    expect(fractionText(multiply(half, third))).toBe('1/6')
    expect(fractionText(divide(half, third))).toBe('3/2')
    expect(fractionText(add(half, half))).toBe('1')
    expect(fractionText(divide(half, fraction(-1n, 4n)))).toBe('-2')
    expect(() => divide(half, fraction(0n))).toThrow('Dividing by 0 has no answer.')
  })
})

describe('writing', () => {
  it('writes mixed numbers', () => {
    expect(mixedText(fraction(7n, 4n))).toBe('1 3/4')
    expect(mixedText(fraction(-7n, 4n))).toBe('-1 3/4')
    expect(mixedText(fraction(3n, 4n))).toBe('3/4')
    expect(mixedText(fraction(-3n, 4n))).toBe('-3/4')
    expect(mixedText(fraction(8n, 4n))).toBe('2')
    expect(mixedText(fraction(0n))).toBe('0')
  })

  it('gives the value as a number', () => {
    expect(toNumber(fraction(3n, 4n))).toBe(0.75)
    expect(toNumber(fraction(-1n, 3n))).toBe(-1 / 3)
    expect(toNumber(fraction(2n, 3n))).toBe(2 / 3)
    expect(toNumber(fraction(1n, 10n ** 20n))).toBe(1e-20)
    expect(toNumber(fraction(10n ** 20n, 3n))).toBeCloseTo(1e20 / 3, -5)
    expect(toNumber(fraction(0n))).toBe(0)
  })

  it('finds the digits that repeat', () => {
    expect(repeating(fraction(1n, 3n))).toEqual({ once: '', block: '3' })
    expect(repeating(fraction(1n, 6n))).toEqual({ once: '1', block: '6' })
    expect(repeating(fraction(-22n, 7n))).toEqual({ once: '', block: '142857' })
    expect(repeating(fraction(1n, 8n))).toEqual({ once: '125', block: '' })
    expect(repeating(fraction(5n))).toEqual({ once: '', block: '' })
    expect(repeating(fraction(1n, 12n))).toEqual({ once: '08', block: '3' })
    expect(repeating(fraction(1n, 97n), 96)?.block).toHaveLength(96)
    expect(repeating(fraction(1n, 97n))).toBeNull()
    expect(repeating(fraction(1n, 9973n))).toBeNull()
  })
})
