import { describe, expect, it } from 'vitest'
import { code128, code128Check, code128Values } from './code128.js'
import { code39, code39Text } from './code39.js'
import { ean13, gtinCheckDigit, readGtin } from './ean.js'
import { linearBarcodeSvg, retailBarcodeSvg } from './render.js'

describe('Code 128', () => {
  it.each([
    // Start B, then one value for each character.
    ['A', [104, 33], 34],
    ['ab12cd', [104, 65, 66, 17, 18, 67, 68], 34],
    // All digits: start C, two digits for each value.
    ['12', [105, 12], 14],
    ['1234', [105, 12, 34], 82],
    // An odd run at the start ends in set B.
    ['12345', [105, 12, 34, 100, 21], 54],
    // Four digits at the end, or six in the middle, are worth a switch to C.
    ['AB1234', [104, 33, 34, 99, 12, 34], 102],
    ['AB123456CD', [104, 33, 34, 99, 12, 34, 56, 100, 35, 36], 94],
  ])('%j', (text, values, check) => {
    expect(code128Values(text)).toEqual(values)
    expect(code128Check(values)).toBe(check)
  })

  it('gives an odd run its first digit in set B', () => {
    expect(code128Values('AB12345')).toEqual([104, 33, 34, 17, 99, 23, 45])
    expect(code128Values('AB1234CD')).toEqual([104, 33, 34, 17, 18, 19, 20, 35, 36])
  })

  it('draws start, data, check and stop, 11 modules each and 13 for the stop', () => {
    expect(code128('A')).toBe('1101001000010100011000100010110001100011101011')
    expect(code128('A')).toHaveLength(11 * 3 + 13)
    expect(code128('1234')).toHaveLength(11 * 4 + 13)
    // Every symbol starts with a bar and ends with the stop pattern.
    expect(code128('Hello, World!')).toMatch(/^11010010000.*1100011101011$/)
  })

  it('refuses what it cannot hold', () => {
    expect(() => code128('')).toThrow('Enter the text for the barcode.')
    expect(() => code128('café')).toThrow('“é” is not one of them')
    expect(() => code128('a\tb')).toThrow('is not one of them')
  })
})

describe('Code 39', () => {
  it('draws an asterisk before and after the text', () => {
    expect(code39('A')).toBe('10001011101110101110101000101110100010111011101')
    // Each character is 15 modules with a 1-module gap: 16 × 3 − 1.
    expect(code39('A')).toHaveLength(47)
    expect(code39('a')).toBe(code39('A'))
  })

  it('refuses what it cannot hold', () => {
    expect(code39Text('abc-12 $/+%.')).toBe('ABC-12 $/+%.')
    expect(() => code39('')).toThrow('Enter the text for the barcode.')
    expect(() => code39('a*b')).toThrow('“*” is not one of them')
    expect(() => code39('a_b')).toThrow('“_” is not one of them. Code 128 holds more.')
  })
})

describe('EAN-13 and UPC-A', () => {
  it.each([
    ['590123412345', '7'],
    ['400638133393', '1'],
    ['978030640615', '7'],
    ['03600029145', '2'],
    ['00000000000', '0'],
  ])('the check digit of %s is %s', (digits, check) => {
    expect(gtinCheckDigit(digits)).toBe(check)
  })

  it('reads a number with or without its check digit', () => {
    expect(readGtin('590123412345', 13, 'An EAN-13 barcode')).toBe('5901234123457')
    expect(readGtin('5 901234 123457', 13, 'An EAN-13 barcode')).toBe('5901234123457')
    expect(readGtin('0-36000-29145-2', 12, 'A UPC-A barcode')).toBe('036000291452')
    expect(readGtin('03600029145', 12, 'A UPC-A barcode')).toBe('036000291452')
  })

  it('explains a wrong number', () => {
    expect(() => readGtin('5901234123458', 13, 'An EAN-13 barcode')).toThrow(
      'The last digit should be 7, not 8',
    )
    expect(() => readGtin('12345', 13, 'An EAN-13 barcode')).toThrow(
      'An EAN-13 barcode has 13 digits. Enter all 13, or the first 12 to have the check digit worked out.',
    )
    expect(() => readGtin('59012341234AB', 13, 'An EAN-13 barcode')).toThrow('has 13 digits')
    expect(() => readGtin('', 12, 'A UPC-A barcode')).toThrow('A UPC-A barcode has 12 digits')
  })

  it('draws 95 modules: guards around two halves of six digits', () => {
    expect(ean13('5901234123457')).toBe(
      '10100010110100111011001100100110111101001110101010110011011011001000010101110010011101000100101',
    )
    // A UPC-A is an EAN-13 that starts with 0.
    expect(ean13('0036000291452')).toBe(
      '10100011010111101010111100011010001101000110101010110110011101001100110101110010011101101100101',
    )
    for (let first = 0; first <= 9; first++) {
      const modules = ean13(`${first}123456789012`)
      expect(modules).toHaveLength(95)
      expect(modules).toMatch(/^101.{42}01010.{42}101$/)
    }
  })
})

describe('rendering', () => {
  it('draws one rectangle for each run of bars, inside a quiet zone', () => {
    const svg = linearBarcodeSvg('1101', { text: 'A<1' })
    expect(svg).toMatch(
      /^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" viewBox="0 0 24 76" width="48" height="152">/,
    )
    expect(svg).toContain(
      '<rect x="10" y="5" width="2" height="50"/><rect x="13" y="5" width="1" height="50"/>',
    )
    expect(svg).toContain('>A&lt;1</text>')
    expect(svg.match(/<rect /g)).toHaveLength(3)
  })

  it('leaves the text out when asked', () => {
    const svg = linearBarcodeSvg('101', { height: 20 })
    expect(svg).not.toContain('<text')
    expect(svg).toContain('viewBox="0 0 23 30"')
  })

  it('draws the guard bars of a retail barcode longer, with the digits between them', () => {
    const svg = retailBarcodeSvg(ean13('5901234123457'), ['5', '901234', '123457', ''])
    expect(svg).toContain('viewBox="0 0 117 80"')
    // The start guard: two bars of full height.
    expect(svg).toContain(
      '<rect x="11" y="5" width="1" height="65"/><rect x="13" y="5" width="1" height="65"/>',
    )
    expect(svg).toContain('text-anchor="end" font-family="Helvetica, Arial, sans-serif">5</text>')
    expect(svg).toContain('>901234</text>')
    expect(svg).toContain('>123457</text>')
    expect(svg.match(/<text /g)).toHaveLength(3)
  })

  it('draws the first and last digit of a UPC-A at full height, and outside the bars', () => {
    const svg = retailBarcodeSvg(ean13('0036000291452'), ['0', '36000', '29145', '2'])
    expect(svg.match(/<text /g)).toHaveLength(4)
    expect(svg).toContain('text-anchor="start" font-family="Helvetica, Arial, sans-serif">2</text>')
    const tall = svg.match(/height="65"/g).length
    const plain = retailBarcodeSvg(ean13('0036000291452'), ['0', '036000', '291452', ''])
    expect(tall).toBeGreaterThan(plain.match(/height="65"/g).length)
  })
})
