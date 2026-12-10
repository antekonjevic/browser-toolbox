import { describe, expect, it } from 'vitest'
import { readHex } from './color.js'
import { NEEDS, contrastRatio, luminance, ratioText, reach, textLevel } from './contrast.js'

const ratio = (one, other) => contrastRatio(readHex(one), readHex(other))

describe('contrast', () => {
  it('measures luminance from black to white', () => {
    expect(luminance(readHex('#000'))).toBe(0)
    expect(luminance(readHex('#fff'))).toBeCloseTo(1, 12)
    expect(luminance(readHex('#ff0000'))).toBeCloseTo(0.2126, 12)
    expect(luminance(readHex('#808080'))).toBeCloseTo(0.2158605, 6)
  })

  it('gives the ratio of two colors, whichever comes first', () => {
    expect(ratio('#000', '#fff')).toBeCloseTo(21, 10)
    expect(ratio('#fff', '#000')).toBeCloseTo(21, 10)
    expect(ratio('#1c7ed6', '#1c7ed6')).toBe(1)
    // Well-known grays on white: the first passes AA, the second just does not.
    expect(ratio('#767676', '#fff')).toBeCloseTo(4.5422, 3)
    expect(ratio('#777777', '#fff')).toBeCloseTo(4.4781, 3)
    expect(ratio('#ff0000', '#fff')).toBeCloseTo(3.9985, 3)
  })

  it('writes a ratio without rounding it up', () => {
    expect(ratioText(21)).toBe('21.00:1')
    expect(ratioText(4.4999)).toBe('4.49:1')
    expect(ratioText(4.5)).toBe('4.50:1')
    expect(ratioText(3.9985)).toBe('3.99:1')
    expect(ratioText(1)).toBe('1.00:1')
    // A ratio that is 7 but for the last bit of the arithmetic.
    expect(ratioText(6.999999999999)).toBe('7.00:1')
  })

  it('names the strongest claim for text', () => {
    expect(textLevel(21)).toBe('AAA')
    expect(textLevel(NEEDS.aaa)).toBe('AAA')
    expect(textLevel(6.99)).toBe('AA')
    expect(textLevel(NEEDS.aa)).toBe('AA')
    expect(textLevel(4.49)).toBe('AA large')
    expect(textLevel(NEEDS.aaLarge)).toBe('AA large')
    expect(textLevel(2.99)).toBe('Fail')
  })

  it('finds the nearest color of the same hue that has enough contrast', () => {
    const white = readHex('#fff')
    // A blue a little too light for white gets a little darker.
    const blue = reach(readHex('#1c7ed6'), white, 4.5)
    expect(blue).toBe('#1378d0')
    expect(ratio(blue, '#fff')).toBeGreaterThanOrEqual(4.5)
    expect(ratio(blue, '#fff')).toBeLessThan(4.6)
    // A light color on a dark background gets lighter.
    const onDark = reach(readHex('#5c7cfa'), readHex('#343a40'), 4.5)
    expect(onDark).toBe('#7f9eff')
    expect(ratio(onDark, '#343a40')).toBeGreaterThanOrEqual(4.5)
    // A color that already has enough stays.
    expect(reach(readHex('#000'), white, 4.5)).toBe('#000000')
  })

  it('turns the other way when the way a color leans is too short', () => {
    // Lighter than the gray behind it, but white would not be enough.
    expect(reach(readHex('#808080'), readHex('#7a7a7a'), 4.5)).toBe('#0d0d0d')
    expect(reach(readHex('#7a7a7a'), readHex('#808080'), 4.5)).toBe('#171717')
    expect(ratio('#171717', '#808080')).toBeGreaterThanOrEqual(4.5)
    expect(ratio('#181818', '#808080')).toBeLessThan(4.5)
  })

  it('gives nothing when no lightness is enough', () => {
    expect(reach(readHex('#1c7ed6'), readHex('#777777'), 7)).toBeNull()
  })
})
