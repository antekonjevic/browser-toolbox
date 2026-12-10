import { describe, expect, it } from 'vitest'
import { ToolError } from '#toolkit/tool-error.js'
import {
  AND_FIELD,
  CURRENCIES,
  LETTERS_FIELD,
  MOST_DIGITS,
  amountWords,
  letterCase,
  numberWords,
  ordinalWords,
  readDigits,
  wholeWords,
} from './number-words.js'

describe('wholeWords', () => {
  it.each([
    ['0', 'zero'],
    ['7', 'seven'],
    ['13', 'thirteen'],
    ['20', 'twenty'],
    ['21', 'twenty-one'],
    ['99', 'ninety-nine'],
    ['100', 'one hundred'],
    ['101', 'one hundred one'],
    ['110', 'one hundred ten'],
    ['999', 'nine hundred ninety-nine'],
    ['1000', 'one thousand'],
    ['1001', 'one thousand one'],
    ['1234', 'one thousand two hundred thirty-four'],
    ['10000', 'ten thousand'],
    ['100000', 'one hundred thousand'],
    ['1000000', 'one million'],
    ['1000001', 'one million one'],
    ['1200300', 'one million two hundred thousand three hundred'],
    ['2000000000', 'two billion'],
    ['0042', 'forty-two'],
    ['000', 'zero'],
  ])('%s is %s', (digits, words) => {
    expect(wholeWords(digits)).toBe(words)
  })

  it.each([
    ['101', 'one hundred and one'],
    ['120', 'one hundred and twenty'],
    ['1001', 'one thousand and one'],
    ['1100', 'one thousand one hundred'],
    ['1234', 'one thousand two hundred and thirty-four'],
    ['1000000', 'one million'],
    ['1000042', 'one million and forty-two'],
    ['2500', 'two thousand five hundred'],
    ['42', 'forty-two'],
  ])('with "and", %s is %s', (digits, words) => {
    expect(wholeWords(digits, { and: true })).toBe(words)
  })

  it('names numbers up to vigintillions', () => {
    expect(MOST_DIGITS).toBe(66)
    expect(wholeWords(`1${'0'.repeat(63)}`)).toBe('one vigintillion')
    expect(wholeWords(`1${'0'.repeat(33)}`)).toBe('one decillion')
    expect(wholeWords('9'.repeat(66))).toMatch(
      /^nine hundred ninety-nine vigintillion .* ninety-nine$/,
    )
    expect(wholeWords('1000000000000000000001')).toBe('one sextillion one')
  })

  it('refuses longer numbers', () => {
    expect(() => wholeWords('1'.repeat(67))).toThrow(ToolError)
    expect(() => wholeWords('1'.repeat(67))).toThrow('67 digits')
    expect(wholeWords(`0${'1'.repeat(66)}`)).toMatch(/^one hundred eleven vigintillion/)
  })
})

describe('ordinalWords', () => {
  it.each([
    ['zero', 'zeroth'],
    ['one', 'first'],
    ['two', 'second'],
    ['three', 'third'],
    ['four', 'fourth'],
    ['five', 'fifth'],
    ['eight', 'eighth'],
    ['nine', 'ninth'],
    ['twelve', 'twelfth'],
    ['twenty', 'twentieth'],
    ['twenty-one', 'twenty-first'],
    ['forty-two', 'forty-second'],
    ['one hundred', 'one hundredth'],
    ['one hundred three', 'one hundred third'],
    ['one thousand', 'one thousandth'],
    ['two million', 'two millionth'],
    ['nineteen', 'nineteenth'],
  ])('%s becomes %s', (words, ordinal) => {
    expect(ordinalWords(words)).toBe(ordinal)
  })
})

describe('readDigits', () => {
  it.each(['1,5', '12,50', '1.234,56', '1 234,50'])('does not guess at the comma of %s', (text) => {
    expect(() => readDigits(text)).toThrow(ToolError)
    expect(() => readDigits(text)).toThrow('A comma can only separate thousands')
  })

  it('takes commas between thousands, the Indian way too', () => {
    expect(readDigits('1,234,567.50')).toEqual({
      negative: false,
      whole: '1234567',
      fraction: '50',
    })
    expect(readDigits('12,34,567')).toEqual({ negative: false, whole: '1234567', fraction: '' })
  })

  it.each([
    ['42', { negative: false, whole: '42', fraction: '' }],
    ['-1,234.50', { negative: true, whole: '1234', fraction: '50' }],
    ['\u{2212}7', { negative: true, whole: '7', fraction: '' }],
    ['+7', { negative: false, whole: '7', fraction: '' }],
    ['1 234 567', { negative: false, whole: '1234567', fraction: '' }],
    ["1'000_000", { negative: false, whole: '1000000', fraction: '' }],
    ['.5', { negative: false, whole: '0', fraction: '5' }],
    ['5.', { negative: false, whole: '5', fraction: '' }],
    ['007', { negative: false, whole: '7', fraction: '' }],
    ['0.0', { negative: false, whole: '0', fraction: '0' }],
  ])('reads %s', (text, parts) => {
    expect(readDigits(text)).toEqual(parts)
  })

  it.each(['', 'abc', '1.2.3', '.', '-', '1e6', '12a', '½'])('refuses "%s"', (text) => {
    expect(() => readDigits(text)).toThrow(ToolError)
  })
})

describe('numberWords', () => {
  it.each([
    ['123', 'one hundred twenty-three'],
    ['-12', 'minus twelve'],
    ['3.14', 'three point one four'],
    ['0.05', 'zero point zero five'],
    ['-0.5', 'minus zero point five'],
    ['-0', 'zero'],
    ['-0.00', 'zero point zero zero'],
    ['1,000,000', 'one million'],
  ])('%s is %s', (text, words) => {
    expect(numberWords(text)).toBe(words)
  })

  it('follows the options', () => {
    expect(numberWords('105', { and: true })).toBe('one hundred and five')
    expect(numberWords('21', { ordinal: true })).toBe('twenty-first')
    expect(numberWords('101', { ordinal: true, and: true })).toBe('one hundred and first')
    expect(numberWords('0', { ordinal: true })).toBe('zeroth')
  })

  it('has ordinals of whole numbers from 0 only', () => {
    expect(() => numberWords('2.5', { ordinal: true })).toThrow('no ordinal form')
    expect(() => numberWords('-3', { ordinal: true })).toThrow(ToolError)
  })
})

describe('letterCase', () => {
  const words = 'one hundred and twenty-three'
  it('changes the letters', () => {
    expect(letterCase(words, 'lower')).toBe(words)
    expect(letterCase(words, 'sentence')).toBe('One hundred and twenty-three')
    expect(letterCase(words, 'upper')).toBe('ONE HUNDRED AND TWENTY-THREE')
    expect(letterCase(words, 'title')).toBe('One Hundred and Twenty-Three')
    expect(letterCase('five and 07/100 dollars only', 'title')).toBe('Five and 07/100 Dollars Only')
  })
})

describe('the shared choices', () => {
  it('offers the four letter cases and the British "and"', () => {
    expect(LETTERS_FIELD.data.map((item) => item.value)).toEqual([
      'lower',
      'sentence',
      'title',
      'upper',
    ])
    expect(AND_FIELD).toMatchObject({ id: 'and', type: 'switch', default: false })
  })
})

describe('amountWords', () => {
  it.each([
    ['1234.56', 'one thousand two hundred thirty-four and 56/100 dollars'],
    ['1,234.5', 'one thousand two hundred thirty-four and 50/100 dollars'],
    ['100', 'one hundred and 00/100 dollars'],
    ['0.07', 'zero and 07/100 dollars'],
    ['$2,500.00', 'two thousand five hundred and 00/100 dollars'],
    ['USD 12.30', 'twelve and 30/100 dollars'],
    ['12.30 USD', 'twelve and 30/100 dollars'],
    ['45.', 'forty-five and 00/100 dollars'],
  ])('writes %s as on a check', (text, words) => {
    expect(amountWords(text)).toBe(words)
  })

  it.each([
    ['1234.56', 'dollar', 'one thousand two hundred thirty-four dollars and fifty-six cents'],
    ['1.01', 'dollar', 'one dollar and one cent'],
    ['1', 'euro', 'one euro'],
    ['2', 'euro', 'two euros'],
    ['0.5', 'euro', 'fifty cents'],
    ['0', 'dollar', 'zero dollars'],
    ['3.01', 'pound', 'three pounds and one penny'],
    ['3.2', 'pound', 'three pounds and twenty pence'],
    ['7.5', 'rupee', 'seven rupees and fifty paise'],
    ['1.01', 'peso', 'one peso and one centavo'],
    ['9.99', 'franc', 'nine francs and ninety-nine centimes'],
    ['12.34', 'none', 'twelve and thirty-four hundredths'],
    ['0.01', 'none', 'zero and one hundredth'],
    ['12', 'none', 'twelve'],
  ])('writes %s in %s with the cents in words', (text, currency, words) => {
    expect(amountWords(text, { currency, cents: 'words' })).toBe(words)
  })

  it('follows the other options', () => {
    expect(amountWords('105.5', { and: true })).toBe('one hundred and five and 50/100 dollars')
    expect(amountWords('20', { only: true })).toBe('twenty and 00/100 dollars only')
    expect(amountWords('20', { currency: 'none' })).toBe('twenty and 00/100')
    expect(amountWords('20', { currency: 'pound', cents: 'words', only: true })).toBe(
      'twenty pounds only',
    )
  })

  it('knows six currencies', () => {
    expect(Object.keys(CURRENCIES)).toEqual(['dollar', 'euro', 'pound', 'rupee', 'peso', 'franc'])
  })

  it.each([
    ['-5', 'cannot be negative'],
    ['1.234', 'more than two decimals'],
    ['abc', 'not a number'],
    ['', 'not a number'],
    ['$', 'not a number'],
  ])('refuses "%s"', (text, message) => {
    expect(() => amountWords(text)).toThrow(ToolError)
    expect(() => amountWords(text)).toThrow(message)
  })
})
