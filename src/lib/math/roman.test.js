import { describe, expect, it } from 'vitest'
import { ToolError } from '#toolkit/tool-error.js'
import { LARGEST, fromRoman, toRoman } from './roman.js'

const KNOWN = [
  [1, 'I'],
  [4, 'IV'],
  [9, 'IX'],
  [14, 'XIV'],
  [40, 'XL'],
  [90, 'XC'],
  [400, 'CD'],
  [444, 'CDXLIV'],
  [900, 'CM'],
  [1994, 'MCMXCIV'],
  [2026, 'MMXXVI'],
  [3888, 'MMMDCCCLXXXVIII'],
  [3999, 'MMMCMXCIX'],
  [4000, 'I\u{305}V\u{305}'],
  [5000, 'V\u{305}'],
  [10_000, 'X\u{305}'],
  [14_500, 'X\u{305}I\u{305}V\u{305}D'],
  [1_000_000, 'M\u{305}'],
  [3_999_999, 'M\u{305}M\u{305}M\u{305}C\u{305}M\u{305}X\u{305}C\u{305}I\u{305}X\u{305}CMXCIX'],
]

describe('toRoman', () => {
  it.each(KNOWN)('writes %d as %s', (number, numeral) => {
    expect(toRoman(number)).toBe(numeral)
  })

  it.each([0, -3, 2.5, LARGEST + 1, NaN])('refuses %d', (number) => {
    expect(() => toRoman(number)).toThrow(ToolError)
  })

  it('says that there is no zero', () => {
    expect(() => toRoman(0)).toThrow('no zero')
    expect(() => toRoman(-1)).toThrow('-1 cannot be written')
  })
})

describe('fromRoman', () => {
  it.each(KNOWN)('reads %d from %s', (number, numeral) => {
    expect(fromRoman(numeral)).toBe(number)
  })

  it('reads small letters and ignores space around', () => {
    expect(fromRoman(' mcmxciv ')).toBe(1994)
  })

  it('gives back every number it can write', () => {
    for (let number = 1; number <= 5000; number += 1) {
      expect(fromRoman(toRoman(number))).toBe(number)
    }
    for (let number = 5000; number <= LARGEST; number += 9973) {
      expect(fromRoman(toRoman(number))).toBe(number)
    }
  })

  it.each([
    ['IIII', '4 is written IV'],
    ['VV', '10 is written X'],
    ['IC', '99 is written XCIX'],
    ['IIX', '8 is written VIII'],
    ['MMMM', '4000 is written I\u{305}V\u{305}'],
    ['XM', '990 is written CMXC'],
  ])('refuses %s and gives the standard form', (numeral, hint) => {
    expect(() => fromRoman(numeral)).toThrow(ToolError)
    expect(() => fromRoman(numeral)).toThrow(hint)
  })

  it('refuses what is not a numeral at all', () => {
    expect(() => fromRoman('')).toThrow('Type a Roman numeral')
    expect(() => fromRoman('ABC')).toThrow('the letters are')
    expect(() => fromRoman('12')).toThrow('the letters are')
    expect(() => fromRoman('\u{305}X')).toThrow('the letters are')
    // A line over a letter that is under a line already.
    expect(() => fromRoman('M\u{305}\u{305}')).toThrow('the letters are')
    // Below 1 and above the largest have no standard form to point to.
    expect(() => fromRoman('M\u{305}M\u{305}M\u{305}M\u{305}')).toThrow(/standard form\.$/)
    expect(() => fromRoman('IVX')).toThrow(/standard form\./)
  })
})
