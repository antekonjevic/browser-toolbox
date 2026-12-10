import { describe, expect, it } from 'vitest'
import { cssNumber, cssRule, fadedColor, px } from './css.js'

describe('writing CSS', () => {
  it('writes numbers without needless digits', () => {
    expect(cssNumber(1.5)).toBe('1.5')
    expect(cssNumber(0.8333333)).toBe('0.83')
    expect(cssNumber(0.8333333, 4)).toBe('0.8333')
    expect(cssNumber(-0.001)).toBe('0')
    expect(cssNumber(12)).toBe('12')
  })

  it('writes pixels, and zero without a unit', () => {
    expect(px(8)).toBe('8px')
    expect(px(-4.5)).toBe('-4.5px')
    expect(px(0)).toBe('0')
    expect(px(0.001)).toBe('0')
  })

  it('writes a rule', () => {
    expect(
      cssRule('.box', [
        ['width', '10px'],
        ['color', 'red'],
      ]),
    ).toBe('.box {\n  width: 10px;\n  color: red;\n}')
  })

  it('writes a color at an opacity', () => {
    expect(fadedColor('#1C7ED6', 'The color')).toBe('#1c7ed6')
    expect(fadedColor('f80', 'The color', 100)).toBe('#ff8800')
    expect(fadedColor('#000', 'The shadow', 25)).toBe('rgb(0 0 0 / 0.25)')
    expect(fadedColor('#1c7ed6', 'The color', 0)).toBe('rgb(28 126 214 / 0)')
    expect(() => fadedColor('blue', 'The shadow color', 50)).toThrow(
      'The shadow color must be a hex color such as #1c7ed6.',
    )
  })
})
