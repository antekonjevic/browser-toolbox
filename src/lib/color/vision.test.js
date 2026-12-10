import { describe, expect, it } from 'vitest'
import { readHex, writeHex } from './color.js'
import { DEFICIENCIES, difference, simulate, simulatePixels } from './vision.js'

const seen = (hex, deficiency) => writeHex(simulate(readHex(hex), deficiency))

describe('simulate', () => {
  it('leaves white, black and gray as they are', () => {
    for (const { value } of DEFICIENCIES) {
      expect(seen('#ffffff', value)).toBe('#ffffff')
      expect(seen('#000000', value)).toBe('#000000')
      expect(seen('#808080', value)).toBe('#808080')
    }
  })

  it('shows red and green alike without red or green cones', () => {
    expect(seen('#ff0000', 'protanopia')).toBe('#6d5f00')
    expect(seen('#00ff00', 'protanopia')).toBe('#ffe500')
    expect(seen('#ff0000', 'deuteranopia')).toBe('#a39000')
    expect(seen('#00ff00', 'deuteranopia')).toBe('#efd63a')
    expect(seen('#0000ff', 'deuteranopia')).toBe('#003dfb')
  })

  it('shows blue and green alike without blue cones', () => {
    expect(seen('#0000ff', 'tritanopia')).toBe('#006b96')
    expect(seen('#00ff00', 'tritanopia')).toBe('#00f7d9')
    expect(seen('#ff0000', 'tritanopia')).toBe('#ff000f')
  })

  it('leaves only lightness without color', () => {
    expect(seen('#ff0000', 'achromatopsia')).toBe('#7f7f7f')
    expect(seen('#00ff00', 'achromatopsia')).toBe('#dcdcdc')
    expect(seen('#0000ff', 'achromatopsia')).toBe('#4c4c4c')
  })

  it('keeps the opacity', () => {
    expect(seen('#ff000080', 'protanopia')).toBe('#6d5f0080')
    expect(simulate({ r: 1, g: 0, b: 0 }, 'achromatopsia').alpha).toBe(1)
  })
})

describe('simulatePixels', () => {
  it('changes the pixels of an image the way it changes a color', () => {
    const colors = ['#ff0000', '#00ff00', '#0000ff', '#ff8800', '#1c7ed6', '#ffffff', '#123456']
    for (const { value } of DEFICIENCIES) {
      const data = new Uint8ClampedArray(
        colors.flatMap((hex) => [
          ...hex
            .slice(1)
            .match(/../g)
            .map((pair) => parseInt(pair, 16)),
          200,
        ]),
      )
      expect(simulatePixels(data, value)).toBe(data)
      const hex = (at) =>
        `#${[...data.slice(at * 4, at * 4 + 3)].map((part) => part.toString(16).padStart(2, '0')).join('')}`
      expect(colors.map((_, at) => hex(at))).toEqual(colors.map((color) => seen(color, value)))
      // The opacity of each pixel stays.
      expect(colors.map((_, at) => data[at * 4 + 3])).toEqual(colors.map(() => 200))
    }
  })
})

describe('difference', () => {
  it('is 0 for one color and 1 from black to white', () => {
    expect(difference(readHex('#1c7ed6'), readHex('#1c7ed6'))).toBe(0)
    expect(difference(readHex('#000'), readHex('#fff'))).toBeCloseTo(1, 6)
    expect(difference(readHex('#fff'), readHex('#000'))).toBeCloseTo(1, 6)
  })

  it('is small for colors that look alike and large for those that do not', () => {
    expect(difference(readHex('#1c7ed6'), readHex('#1c7fd6'))).toBeLessThan(0.01)
    expect(difference(readHex('#ff0000'), readHex('#00ff00'))).toBeGreaterThan(0.5)
    // Red and green of the same lightness come close without green cones.
    const [red, green] = ['#d9480f', '#5c940d'].map((hex) => simulate(readHex(hex), 'deuteranopia'))
    expect(difference(red, green)).toBeLessThan(0.08)
  })
})
