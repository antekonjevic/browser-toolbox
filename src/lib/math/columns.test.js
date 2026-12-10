import { describe, expect, it } from 'vitest'
import { columnLetters, columnNumber } from './columns.js'

describe('columnNumber', () => {
  it('reads letters as a number, with A as 1', () => {
    const known = {
      A: 1,
      Z: 26,
      AA: 27,
      AZ: 52,
      BA: 53,
      ZZ: 702,
      AAA: 703,
      XFD: 16_384,
      ZZZ: 18_278,
    }
    for (const [letters, number] of Object.entries(known)) {
      expect(columnNumber(letters), letters).toBe(number)
    }
    expect(columnNumber(' ab ')).toBe(28)
    expect(columnNumber('$C')).toBe(3)
  })

  it('says what is wrong with anything else', () => {
    expect(() => columnNumber('B12')).toThrow(
      '“B12” is a cell. Leave out the row, 12, to get the number of column B.',
    )
    expect(() => columnNumber('$ab$7')).toThrow(/column AB/)
    expect(() => columnNumber('12')).toThrow(/not a column/)
    expect(() => columnNumber('A-B')).toThrow(/not a column/)
    expect(() => columnNumber('')).toThrow(/not a column/)
    expect(() => columnNumber('ABCDEFGHIJK')).toThrow(/11 letters/)
    expect(columnNumber('ABCDEFGHIJ')).toBeGreaterThan(1e12)
  })
})

describe('columnLetters', () => {
  it('writes a number as letters, with 1 as A', () => {
    const known = {
      1: 'A',
      26: 'Z',
      27: 'AA',
      52: 'AZ',
      53: 'BA',
      702: 'ZZ',
      703: 'AAA',
      16384: 'XFD',
    }
    for (const [number, letters] of Object.entries(known)) {
      expect(columnLetters(Number(number)), number).toBe(letters)
    }
  })

  it('is the reverse of columnNumber', () => {
    for (let number = 1; number <= 20_000; number++) {
      expect(columnNumber(columnLetters(number))).toBe(number)
    }
  })

  it('refuses what is no column number', () => {
    for (const number of [0, -1, 1.5, NaN, Infinity, 2 ** 60]) {
      expect(() => columnLetters(number), String(number)).toThrow(/whole number of 1 or more/)
    }
  })
})
