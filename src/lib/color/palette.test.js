import { describe, expect, it } from 'vitest'
import { readHex, rgbToHsl, rgbToOklch, writeHex } from './color.js'
import { SCHEMES, TAILWIND_STEPS, harmony, shades, tailwindScale, tints } from './palette.js'

const hexes = (colors) => colors.map((color) => writeHex(color))
const blue = readHex('#1c7ed6')

describe('harmony', () => {
  it('turns the hue by the angles of each scheme', () => {
    expect(hexes(harmony(blue, 'complementary'))).toEqual(['#1c7ed6', '#d6741c'])
    expect(hexes(harmony(blue, 'analogous'))).toEqual(['#1cd6d1', '#1c7ed6', '#1c21d6'])
    expect(hexes(harmony(blue, 'split'))).toEqual(['#1c7ed6', '#d61c21', '#d6d11c'])
    expect(hexes(harmony(blue, 'triadic'))).toEqual(['#1c7ed6', '#d61c7e', '#7ed61c'])
    expect(hexes(harmony(blue, 'tetradic'))).toEqual(['#1c7ed6', '#741cd6', '#d6741c', '#7ed61c'])
    expect(hexes(harmony(blue, 'square'))).toEqual(['#1c7ed6', '#d11cd6', '#d6741c', '#21d61c'])
  })

  it('keeps saturation and lightness, and has a label for every scheme', () => {
    for (const { value, label } of SCHEMES) {
      const colors = harmony(blue, value)
      expect(label).toContain(`(${colors.length} colors)`)
      expect(hexes(colors)).toContain('#1c7ed6')
      if (value === 'monochromatic') continue
      for (const color of colors) {
        expect(rgbToHsl(color).s).toBeCloseTo(rgbToHsl(blue).s, 6)
        expect(rgbToHsl(color).l).toBeCloseTo(rgbToHsl(blue).l, 6)
      }
    }
  })

  it('makes one hue lighter and darker, the base among the five', () => {
    expect(hexes(harmony(blue, 'monochromatic'))).toEqual([
      '#0a2e4f',
      '#135692',
      '#1c7ed6',
      '#56a3e9',
      '#99c8f2',
    ])
    // A very light and a very dark base stay in the row, at its end.
    expect(hexes(harmony(readHex('#f0f8ff'), 'monochromatic'))[4]).toBe('#f0f8ff')
    expect(hexes(harmony(readHex('#00060d'), 'monochromatic'))[0]).toBe('#00060d')
    expect(hexes(harmony(readHex('#808080'), 'monochromatic'))).toEqual([
      '#343434',
      '#5a5a5a',
      '#808080',
      '#a6a6a6',
      '#cccccc',
    ])
  })

  it('drops the opacity of the base', () => {
    expect(hexes(harmony(readHex('#1c7ed680'), 'triadic'))).toEqual([
      '#1c7ed6',
      '#d61c7e',
      '#7ed61c',
    ])
  })
})

describe('shades and tints', () => {
  it('mixes with black, step by step, and stops before black', () => {
    const colors = shades(blue, 5)
    expect(hexes(colors)).toEqual(['#1c7ed6', '#1665ab', '#114c80', '#0b3256', '#06192b'])
    expect(colors.map((color) => color.share)).toEqual([0, 0.2, 0.4, 0.6, 0.8])
  })

  it('mixes with white, step by step, and stops before white', () => {
    const colors = tints(blue, 5)
    expect(hexes(colors)).toEqual(['#1c7ed6', '#4998de', '#77b2e6', '#a4cbef', '#d2e5f7'])
    expect(hexes(tints(readHex('#ff000080'), 2))).toEqual(['#ff0000', '#ff8080'])
  })
})

describe('tailwindScale', () => {
  it('puts the color on the step nearest to it in lightness', () => {
    const scale = tailwindScale(blue)
    expect(scale.map((color) => color.step)).toEqual(TAILWIND_STEPS)
    expect(scale.filter((color) => color.base).map((color) => color.step)).toEqual([500])
    expect(writeHex(scale[5])).toBe('#1c7ed6')
    expect(hexes(scale)).toEqual([
      '#f1f8ff',
      '#ddecfc',
      '#bed9f8',
      '#92c0f3',
      '#579ee7',
      '#1c7ed6',
      '#0068b9',
      '#005599',
      '#00437b',
      '#003462',
      '#03213f',
    ])
  })

  it('gets darker with every step, whatever the color', () => {
    for (const hex of [
      '#ff8800',
      '#000000',
      '#ffffff',
      '#808080',
      '#fff5f5',
      '#2b0a0a',
      '#00ff00',
    ]) {
      const scale = tailwindScale(readHex(hex))
      expect(scale.filter((color) => color.base)).toHaveLength(1)
      expect(hexes(scale)).toContain(hex)
      const lightness = scale.map((color) => rgbToOklch(color).l)
      for (let at = 1; at < lightness.length; at++) {
        expect(lightness[at], `${hex} step ${scale[at].step}`).toBeLessThan(lightness[at - 1])
      }
    }
  })

  it('takes the ends of the scale for white and black', () => {
    expect(tailwindScale(readHex('#ffffff'))[0].base).toBe(true)
    expect(tailwindScale(readHex('#000000'))[10].base).toBe(true)
    expect(tailwindScale(readHex('#00ff00'))[2].base).toBe(true)
  })
})
