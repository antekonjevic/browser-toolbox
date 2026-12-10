import { describe, expect, it } from 'vitest'
import { ToolError } from '#toolkit/tool-error.js'
import { LARGEST_EXPONENT, readDecimal, toPlain, toScientific } from './scientific.js'

describe('readDecimal', () => {
  it.each([
    ['123456', { negative: false, digits: '123456', exponent: 0 }],
    ['-0.00012', { negative: true, digits: '12', exponent: -5 }],
    ['1,234.50', { negative: false, digits: '123450', exponent: -2 }],
    ['1.5e-7', { negative: false, digits: '15', exponent: -8 }],
    ['1.5E+7', { negative: false, digits: '15', exponent: 6 }],
    ['6.022e23', { negative: false, digits: '6022', exponent: 20 }],
    ['1.5 \u{d7} 10^7', { negative: false, digits: '15', exponent: 6 }],
    ['1.5x10^7', { negative: false, digits: '15', exponent: 6 }],
    ['1.5 X 10^-7', { negative: false, digits: '15', exponent: -8 }],
    ['1.5*10**7', { negative: false, digits: '15', exponent: 6 }],
    ['1.5\u{b7}10^(\u{2212}3)', { negative: false, digits: '15', exponent: -4 }],
    ['1.5 \u{d7} 10\u{2077}', { negative: false, digits: '15', exponent: 6 }],
    ['\u{2212}2 \u{d7} 10\u{207b}\u{b9}\u{2070}', { negative: true, digits: '2', exponent: -10 }],
    ['3 \u{d7} 10^\u{207a}\u{b2}', { negative: false, digits: '3', exponent: 2 }],
    ['10^5', { negative: false, digits: '1', exponent: 5 }],
    ['-10^5', { negative: true, digits: '1', exponent: 5 }],
    ['x10^3', { negative: false, digits: '1', exponent: 3 }],
    ['.5', { negative: false, digits: '5', exponent: -1 }],
    ['5.', { negative: false, digits: '5', exponent: 0 }],
    ['+007', { negative: false, digits: '7', exponent: 0 }],
    ['0', { negative: false, digits: '0', exponent: 0 }],
    ['0.000', { negative: false, digits: '0', exponent: -3 }],
  ])('reads %s', (text, parts) => {
    expect(readDecimal(text)).toEqual(parts)
  })

  it.each(['1,5', '12,50', '1.234,56', '1,5e3'])('does not guess at the comma of "%s"', (text) => {
    expect(() => readDecimal(text)).toThrow(ToolError)
    expect(() => readDecimal(text)).toThrow('A comma can only separate thousands')
  })

  it('takes commas between thousands', () => {
    expect(readDecimal('1,234,567.5')).toEqual({
      negative: false,
      digits: '12345675',
      exponent: -1,
    })
  })

  it.each(['', 'abc', '1.2.3', '.', 'e5', '1e', '1e5.5', '1 x 10', '1.5 × 11^7', '--5'])(
    'refuses "%s"',
    (text) => {
      expect(() => readDecimal(text)).toThrow(ToolError)
      expect(() => readDecimal(text)).toThrow('is not a number')
    },
  )

  it('refuses powers of ten that are out of reach', () => {
    expect(() => readDecimal(`1e${LARGEST_EXPONENT + 1}`)).toThrow('out of reach')
    expect(() => readDecimal(`1e-${LARGEST_EXPONENT + 1}`)).toThrow(ToolError)
    expect(readDecimal(`1e${LARGEST_EXPONENT}`).exponent).toBe(LARGEST_EXPONENT)
  })
})

const scientific = (text, options) => toScientific(readDecimal(text), options)

describe('toScientific', () => {
  it.each([
    ['123456', '1.23456 \u{d7} 10^5'],
    ['0.00012', '1.2 \u{d7} 10^-4'],
    ['-299792458', '-2.99792458 \u{d7} 10^8'],
    ['1500', '1.5 \u{d7} 10^3'],
    ['1000', '1 \u{d7} 10^3'],
    ['7', '7 \u{d7} 10^0'],
    ['1.50', '1.50 \u{d7} 10^0'],
    ['0.00150', '1.50 \u{d7} 10^-3'],
    ['12.0', '1.20 \u{d7} 10^1'],
    ['1e100', '1 \u{d7} 10^100'],
    ['25e-1', '2.5 \u{d7} 10^0'],
    ['0', '0'],
    ['0.000', '0'],
    ['-0', '0'],
  ])('writes %s as %s', (text, expected) => {
    expect(scientific(text)).toBe(expected)
  })

  it('writes the power raised, or after an e', () => {
    expect(scientific('123456', { style: 'raised' })).toBe('1.23456 \u{d7} 10\u{2075}')
    expect(scientific('0.00012', { style: 'raised' })).toBe('1.2 \u{d7} 10\u{207b}\u{2074}')
    expect(scientific('1e123', { style: 'raised' })).toBe('1 \u{d7} 10\u{b9}\u{b2}\u{b3}')
    expect(scientific('123456', { style: 'e' })).toBe('1.23456e5')
    expect(scientific('-0.00012', { style: 'e' })).toBe('-1.2e-4')
  })

  it.each([
    ['123456', 3, '1.23 \u{d7} 10^5'],
    ['123456', 4, '1.235 \u{d7} 10^5'],
    ['123456', 1, '1 \u{d7} 10^5'],
    ['123456', 6, '1.23456 \u{d7} 10^5'],
    ['123456', 8, '1.2345600 \u{d7} 10^5'],
    ['1500', 4, '1.500 \u{d7} 10^3'],
    ['999.9', 3, '1.00 \u{d7} 10^3'],
    ['0.0009996', 3, '1.00 \u{d7} 10^-3'],
    ['199.5', 3, '2.00 \u{d7} 10^2'],
    ['129.5', 3, '1.30 \u{d7} 10^2'],
    ['1.25', 2, '1.3 \u{d7} 10^0'],
    ['95', 1, '1 \u{d7} 10^2'],
    ['94', 1, '9 \u{d7} 10^1'],
  ])('rounds %s to %d digits', (text, significant, expected) => {
    expect(scientific(text, { significant })).toBe(expected)
  })

  it.each([
    ['123456', '123.456 \u{d7} 10^3'],
    ['15000', '15 \u{d7} 10^3'],
    ['1500000', '1.5 \u{d7} 10^6'],
    ['100', '100 \u{d7} 10^0'],
    ['0.00012', '120 \u{d7} 10^-6'],
    ['0.0047', '4.7 \u{d7} 10^-3'],
    ['0.047', '47 \u{d7} 10^-3'],
    ['1e-7', '100 \u{d7} 10^-9'],
    ['-2.2e-5', '-22 \u{d7} 10^-6'],
  ])('writes %s in engineering form', (text, expected) => {
    expect(scientific(text, { engineering: true })).toBe(expected)
  })

  it('combines rounding with the engineering form', () => {
    expect(scientific('123456', { engineering: true, significant: 2 })).toBe('120 \u{d7} 10^3')
    expect(scientific('0.047', { engineering: true, significant: 1, style: 'e' })).toBe('50e-3')
  })
})

const plain = (text, options) => toPlain(readDecimal(text), options)

describe('toPlain', () => {
  it.each([
    ['1.23456e5', '123456'],
    ['1.2e-4', '0.00012'],
    ['6.022e23', '602200000000000000000000'],
    ['1.5 \u{d7} 10^3', '1500'],
    ['1.50e0', '1.50'],
    ['1.50e-3', '0.00150'],
    ['1.50e1', '15.0'],
    ['-2.99792458e8', '-299792458'],
    ['1e0', '1'],
    ['10^-3', '0.001'],
    ['1234.5', '1234.5'],
    ['0e5', '0'],
    ['-0e-3', '0.000'],
    ['5e-1', '0.5'],
  ])('writes %s as %s', (text, expected) => {
    expect(plain(text)).toBe(expected)
  })

  it('puts commas between thousands on request', () => {
    expect(plain('6.022e23', { separators: true })).toBe('602,200,000,000,000,000,000,000')
    expect(plain('1.2345678e3', { separators: true })).toBe('1,234.5678')
    expect(plain('1e2', { separators: true })).toBe('100')
    expect(plain('-1e6', { separators: true })).toBe('-1,000,000')
  })

  it('gives back what toScientific was given', () => {
    for (const text of ['123456', '0.00012', '-299792458', '1.50', '0.00150', '7', '1000000']) {
      expect(plain(scientific(text))).toBe(text)
      expect(plain(scientific(text, { style: 'raised' }))).toBe(text)
      expect(plain(scientific(text, { style: 'e' }))).toBe(text)
    }
  })
})
