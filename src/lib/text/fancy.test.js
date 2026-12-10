import { describe, expect, it } from 'vitest'
import { STYLES, styleChoices, styled } from './fancy.js'

const codes = (text) => Array.from(text, (char) => char.codePointAt(0).toString(16)).join(' ')

describe('styled', () => {
  it('writes letters and digits in the mathematical alphabets', () => {
    expect(codes(styled('Az09', 'bold'))).toBe('1d400 1d433 1d7ce 1d7d7')
    expect(codes(styled('Az09', 'sansBold'))).toBe('1d5d4 1d607 1d7ec 1d7f5')
    expect(codes(styled('Az09', 'monospace'))).toBe('1d670 1d6a3 1d7f6 1d7ff')
    expect(codes(styled('Az', 'boldItalic'))).toBe('1d468 1d49b')
    expect(codes(styled('Az', 'sans'))).toBe('1d5a0 1d5d3')
    expect(codes(styled('Az', 'sansItalic'))).toBe('1d608 1d63b')
    expect(codes(styled('Az', 'sansBoldItalic'))).toBe('1d63c 1d66f')
    expect(codes(styled('Az', 'scriptBold'))).toBe('1d4d0 1d503')
    expect(codes(styled('Az', 'frakturBold'))).toBe('1d56c 1d59f')
  })

  it('takes the letters that have a place of their own from there', () => {
    expect(codes(styled('ghi', 'italic'))).toBe('1d454 210e 1d456')
    expect(codes(styled('ABEFHILMRego', 'script'))).toBe(
      '1d49c 212c 2130 2131 210b 2110 2112 2133 211b 212f 210a 2134',
    )
    expect(codes(styled('ACHIRZ', 'fraktur'))).toBe('1d504 212d 210c 2111 211c 2128')
    expect(codes(styled('ACHNPQRZ', 'doubleStruck'))).toBe(
      '1d538 2102 210d 2115 2119 211a 211d 2124',
    )
  })

  it('leaves what a style has no letter for', () => {
    expect(styled('7 - \u{1f600}!', 'italic')).toBe('7 - \u{1f600}!')
    expect(styled('\u{419}\u{e9}', 'smallCaps')).toBe('\u{419}\u{1d07}\u{301}')
    expect(styled('', 'bold')).toBe('')
  })

  it('keeps the accent of an accented letter', () => {
    expect(codes(styled('\u{e9}', 'bold'))).toBe('1d41e 301')
    expect(codes(styled('\u{d1}', 'circled'))).toBe('24c3 303')
  })

  it('keeps line breaks', () => {
    expect(codes(styled('a\nb', 'bold'))).toBe('1d41a a 1d41b')
    expect(codes(styled('a\r\nb', 'strike'))).toBe('61 336 a 62 336')
  })

  it('writes wide letters, and a wide space', () => {
    expect(codes(styled('A b!~', 'wide'))).toBe('ff21 3000 ff42 ff01 ff5e')
  })

  it('circles and squares letters', () => {
    expect(codes(styled('Aa01 9', 'circled'))).toBe('24b6 24d0 24ea 2460 20 2468')
    expect(codes(styled('Aa01 9', 'circledDark'))).toBe('1f150 1f150 24ff 2776 20 277e')
    expect(codes(styled('Cc1', 'squared'))).toBe('1f132 1f132 31')
    expect(codes(styled('Cc', 'squaredDark'))).toBe('1f172 1f172')
  })

  it('asks for the plain letter where a dark square is also an emoji', () => {
    expect(codes(styled('abop', 'squaredDark'))).toBe('1f170 fe0e 1f171 fe0e 1f17e fe0e 1f17f fe0e')
  })

  it('writes small capitals and superscript', () => {
    expect(codes(styled('Fast x', 'smallCaps'))).toBe('46 1d00 a731 1d1b 20 78')
    expect(codes(styled('x2+n Aq', 'superscript'))).toBe('2e3 b2 207a 207f 20 1d2c 71')
  })

  it('turns each line upside down', () => {
    expect(codes(styled('Hi!', 'upsideDown'))).toBe('a1 1d09 48')
    expect(codes(styled('ab\ncd', 'upsideDown'))).toBe('71 250 a 70 254')
    expect(codes(styled('e\u{301}a', 'upsideDown'))).toBe('250 1dd 301')
  })

  it('draws a mark over every character, an emoji with its parts as one', () => {
    expect(codes(styled('a b', 'strike'))).toBe('61 336 20 336 62 336')
    expect(codes(styled('a', 'slash'))).toBe('61 338')
    expect(codes(styled('a', 'underline'))).toBe('61 332')
    expect(codes(styled('a', 'doubleUnderline'))).toBe('61 333')
    expect(codes(styled('a', 'overline'))).toBe('61 305')
    expect(codes(styled('\u{1f44d}\u{1f3fd}e\u{301}', 'strike'))).toBe('1f44d 1f3fd 336 65 301 336')
  })
})

describe('the list of styles', () => {
  it('has a name and an id of its own for each', () => {
    expect(new Set(STYLES.map((style) => style.id)).size).toBe(STYLES.length)
    expect(new Set(STYLES.map((style) => style.name)).size).toBe(STYLES.length)
    expect(STYLES).toHaveLength(26)
  })

  it('changes plain text in every style', () => {
    for (const { id, apply } of STYLES) expect(apply('Hello 123'), id).not.toBe('Hello 123')
  })

  it('gives the choices of a select field', () => {
    expect(styleChoices(['bold', 'strike'])).toEqual([
      { value: 'bold', label: 'Bold' },
      { value: 'strike', label: 'Strikethrough' },
    ])
  })
})
