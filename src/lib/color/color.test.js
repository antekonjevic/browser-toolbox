import { describe, expect, it } from 'vitest'
import {
  FORMAT_FIELD,
  hslToRgb,
  mix,
  oklchToRgb,
  oklchToSrgb,
  over,
  readColor,
  readColorList,
  readHex,
  readHsl,
  readOklch,
  readRgb,
  rgbToHsl,
  rgbToOklch,
  toLinear,
  toStored,
  writeColor,
  writeHex,
  writeHsl,
  writeOklch,
  writeRgb,
} from './color.js'

const refuses = (read, text) =>
  expect(() => read(text)).toThrow(expect.objectContaining({ name: 'ToolError' }))

describe('the four ways of writing a color', () => {
  it.each([
    ['#ff0000', 'rgb(255, 0, 0)', 'hsl(0, 100%, 50%)', 'oklch(62.8% 0.25768 29.23)'],
    ['#00ff00', 'rgb(0, 255, 0)', 'hsl(120, 100%, 50%)', 'oklch(86.64% 0.29483 142.5)'],
    ['#0000ff', 'rgb(0, 0, 255)', 'hsl(240, 100%, 50%)', 'oklch(45.2% 0.31321 264.05)'],
    ['#ffffff', 'rgb(255, 255, 255)', 'hsl(0, 0%, 100%)', 'oklch(100% 0 0)'],
    ['#000000', 'rgb(0, 0, 0)', 'hsl(0, 0%, 0%)', 'oklch(0% 0 0)'],
    ['#808080', 'rgb(128, 128, 128)', 'hsl(0, 0%, 50.2%)', 'oklch(59.99% 0 0)'],
    ['#336699', 'rgb(51, 102, 153)', 'hsl(210, 50%, 40%)', 'oklch(49.93% 0.09866 250.43)'],
    ['#ff8800', 'rgb(255, 136, 0)', 'hsl(32, 100%, 50%)', 'oklch(74.42% 0.18117 56.46)'],
    ['#1c7ed6', 'rgb(28, 126, 214)', 'hsl(208.4, 76.9%, 47.5%)', 'oklch(58.56% 0.15914 251.26)'],
    ['#ff00ff', 'rgb(255, 0, 255)', 'hsl(300, 100%, 50%)', 'oklch(70.17% 0.32249 328.36)'],
    ['#ff0080', 'rgb(255, 0, 128)', 'hsl(329.9, 100%, 50%)', 'oklch(64.53% 0.26034 2.47)'],
  ])('%s is %s, %s and %s', (hex, rgb, hsl, oklch) => {
    const color = readHex(hex)
    expect(writeRgb(color)).toBe(rgb)
    expect(writeHsl(color)).toBe(hsl)
    expect(writeOklch(color)).toBe(oklch)
    // And back: every way of writing it names the same color on a screen.
    expect(writeHex(readRgb(rgb))).toBe(hex)
    expect(writeHex(readHsl(hsl))).toBe(hex)
    expect(writeHex(readOklch(oklch))).toBe(hex)
    expect(readOklch(oklch).outside).toBe(false)
  })

  it('comes back to the same color from every one of the 4,096 short HEX colors', () => {
    for (let n = 0; n < 4096; n++) {
      const hex = `#${n.toString(16).padStart(3, '0').replace(/./g, '$&$&')}`
      const color = readHex(hex)
      expect(writeHex(readOklch(writeOklch(color))), hex).toBe(hex)
      expect(writeHex(readOklch(writeOklch(color, true))), hex).toBe(hex)
      expect(writeHex(hslToRgb(rgbToHsl(color))), hex).toBe(hex)
      expect(writeHex(oklchToRgb(rgbToOklch(color))), hex).toBe(hex)
    }
  })

  it('writes the opacity the way browsers do', () => {
    const half = readHex('#ff880080')
    expect(half.alpha).toBeCloseTo(0.502, 3)
    expect(writeRgb(half)).toBe('rgba(255, 136, 0, 0.5)')
    expect(writeRgb(half, true)).toBe('rgb(255 136 0 / 0.5)')
    expect(writeHsl(half)).toBe('hsla(32, 100%, 50%, 0.5)')
    expect(writeHsl(half, true)).toBe('hsl(32 100% 50% / 0.5)')
    expect(writeOklch(half)).toBe('oklch(74.42% 0.18117 56.46 / 0.5)')
    expect(writeOklch(half, true)).toBe('oklch(0.7442 0.18117 56.46 / 0.5)')
    expect(writeHex(half)).toBe('#ff880080')
    // Two decimals are not enough to name this step of 255.
    expect(writeRgb(readHex('#abcd'))).toBe('rgba(170, 187, 204, 0.867)')
    expect(writeHex(readRgb('rgba(170, 187, 204, 0.867)'))).toBe('#aabbccdd')
    expect(writeHex(readRgb('rgb(0 0 0 / 0)'))).toBe('#00000000')
    expect(writeHex({ r: 1, g: 0.5333, b: 0 }, true)).toBe('#FF8800')
    expect(writeRgb({ r: 1, g: 0.5333, b: 0 })).toBe('rgb(255, 136, 0)')
    expect(writeRgb({ r: 1, g: 0.5333, b: 0 }, true)).toBe('rgb(255 136 0)')
    expect(writeHsl({ r: 1, g: 0.5333, b: 0 }, true)).toBe('hsl(32 100% 50%)')
  })

  it('writes a hue that rounds up to a full turn as 0', () => {
    expect(writeHsl(hslToRgb({ h: 359.97, s: 100, l: 50 }))).toBe('hsl(0, 100%, 50%)')
    expect(writeOklch(oklchToRgb({ l: 0.6, c: 0.1, h: 359.997 }))).toBe('oklch(60% 0.1 0)')
  })
})

describe('reading colors', () => {
  it.each([
    ['#F80', '#ff8800'],
    ['f80', '#ff8800'],
    [' #FF8800 ', '#ff8800'],
    ['ff880080', '#ff880080'],
    ['#f808', '#ff880088'],
  ])('reads the HEX color %s', (text, hex) => {
    expect(writeHex(readHex(text))).toBe(hex)
  })

  it.each(['', '#ff', '#ff880', '#gg0000', 'red', 'rgb(255, 0, 0)', '#ff8800ff0'])(
    'refuses “%s” as HEX',
    (text) => refuses(readHex, text),
  )

  it.each([
    ['rgb(255, 136, 0)', '#ff8800'],
    ['RGB( 255 , 136 , 0 )', '#ff8800'],
    ['rgb(255 136 0)', '#ff8800'],
    ['255, 136, 0', '#ff8800'],
    ['255 136 0', '#ff8800'],
    ['rgb(100%, 53.33%, 0%)', '#ff8800'],
    ['rgba(255, 136, 0, 0.5)', '#ff880080'],
    ['rgb(255 136 0 / 50%)', '#ff880080'],
    ['rgb(254.6, 135.5, .4)', '#ff8800'],
    ['rgb(255 136 0 / 1)', '#ff8800'],
  ])('reads the RGB color %s', (text, hex) => {
    expect(writeHex(readRgb(text))).toBe(hex)
  })

  it.each([
    '',
    'rgb(255, 136)',
    'rgb(256, 0, 0)',
    'rgb(-1, 0, 0)',
    'rgb(255, 136, 0, 2)',
    'rgb(255, 136, 0, -0.1)',
    'rgb(255, 136, 0, 5deg)',
    'rgb(255, 136, 0, 0.5, 1)',
    'rgb(120%, 0%, 0%)',
    'rgb(10deg, 0, 0)',
    'rgb(red, 0, 0)',
    'hsl(32, 100%, 50%)',
    '#ff8800',
  ])('refuses “%s” as RGB', (text) => refuses(readRgb, text))

  it.each([
    ['hsl(32, 100%, 50%)', '#ff8800'],
    ['hsl(32deg 100% 50%)', '#ff8800'],
    ['32, 100, 50', '#ff8800'],
    ['hsla(32, 100%, 50%, 0.5)', '#ff880080'],
    ['hsl(392 100% 50% / 50%)', '#ff880080'],
    ['hsl(-328, 100%, 50%)', '#ff8800'],
    ['hsl(0.5turn, 100%, 50%)', '#00ffff'],
    ['hsl(200grad 100% 50%)', '#00ffff'],
    ['hsl(3.14159265rad 100% 50%)', '#00ffff'],
    ['hsl(none 0% 50%)', '#808080'],
    ['HSL(210, 50%, 40%)', '#336699'],
  ])('reads the HSL color %s', (text, hex) => {
    expect(writeHex(readHsl(text))).toBe(hex)
  })

  it.each([
    'hsl(32, 100%)',
    'hsl(32, 101%, 50%)',
    'hsl(32, 100%, -1%)',
    'hsl(32%, 100%, 50%)',
    'hsl(32, 100deg, 50%)',
    'hsl(32, 100%, 50%, 1.5)',
    'rgb(32, 100, 50)',
    'orange',
  ])('refuses “%s” as HSL', (text) => refuses(readHsl, text))

  it.each([
    ['oklch(74.42% 0.1812 56.46)', '#ff8800'],
    ['oklch(0.7442 0.1812 56.46)', '#ff8800'],
    ['74.42 0.1812 56.46', '#ff8800'],
    ['oklch(74.42%, 0.1812, 56.46deg)', '#ff8800'],
    ['oklch(74.42% 45.3% 56.46)', '#ff8800'],
    ['oklch(74.42% 0.1812 56.46 / 0.5)', '#ff880080'],
    ['oklch(1 0 0)', '#ffffff'],
    ['oklch(100% 0 0)', '#ffffff'],
    ['oklch(none none none)', '#000000'],
    ['OKLCH(59.99% 0 0)', '#808080'],
  ])('reads the OKLCH color %s', (text, hex) => {
    expect(writeHex(readOklch(text))).toBe(hex)
  })

  it.each([
    'oklch(74.42% 0.1812)',
    'oklch(120% 0 0)',
    'oklch(-1% 0 0)',
    'oklch(74.42% -0.1 56)',
    'oklch(74.42% 0.1deg 56)',
    'oklch(74.42deg 0.1 56)',
    'oklch(74.42% 0.1 56%)',
    'oklch(74.42% 0.1 56 / 2)',
    'oklab(74.42% 0.1 0.15)',
    'orange',
  ])('refuses “%s” as OKLCH', (text) => refuses(readOklch, text))
})

describe('colors sRGB cannot show', () => {
  it('keeps the lightness and the hue, and gives up chroma until the color fits', () => {
    const wanted = { l: 0.7, c: 0.4, h: 150 }
    const shown = oklchToSrgb(wanted)
    expect(shown.outside).toBe(true)
    expect(writeHex(shown)).toBe('#00be58')
    const back = rgbToOklch(shown)
    expect(back.l).toBeCloseTo(0.7, 2)
    expect(back.h).toBeCloseTo(150, 0)
    expect(back.c).toBeLessThan(0.2)
    expect(back.c).toBeGreaterThan(0.18)
  })

  it('says so when it reads one', () => {
    expect(readOklch('oklch(90% 0.3 30 / 50%)')).toMatchObject({ outside: true, alpha: 0.5 })
    expect(writeHex(readOklch('oklch(90% 0.3 30 / 50%)'))).toBe('#ffd2c980')
    expect(readOklch('oklch(62.8% 0.2577 29.23)').outside).toBe(false)
  })

  it('does not call a color outside for the rounding of its numbers', () => {
    // Pure red, written with four decimals, lies a hair outside.
    expect(oklchToRgb({ l: 0.628, c: 0.2577, h: 29.23 }).r).toBeGreaterThan(1)
    expect(oklchToSrgb({ l: 0.628, c: 0.2577, h: 29.23 })).toEqual({
      r: 1,
      g: expect.closeTo(0, 2),
      b: expect.closeTo(0, 2),
      outside: false,
    })
  })
})

describe('readColor', () => {
  it('reads each of the four notations', () => {
    for (const text of [
      '#ff8800',
      'FF8800',
      ' #f80 ',
      'rgb(255, 136, 0)',
      'RGBA(255 136 0 / 1)',
      'hsl(32, 100%, 50%)',
      'hsla(32 100% 50%)',
      'oklch(74.42% 0.18117 56.46)',
    ]) {
      expect(writeHex(readColor(text)), text).toBe('#ff8800')
    }
    expect(readColor('#ff880080').alpha).toBeCloseTo(0.502, 3)
  })

  it('says what a color looks like when the text is none', () => {
    for (const text of ['', 'orange', '255, 136, 0', 'lab(50% 40 59)', 'rgb']) {
      expect(() => readColor(text, 'The text color'), text).toThrow(
        /^The text color must be a color such as #1c7ed6, rgb\(28, 126, 214\)/,
      )
    }
    expect(() => readColor('blue')).toThrow(/^The color must be a color such as/)
  })

  it('passes on what the reader of a notation says', () => {
    expect(() => readColor('#ff88000')).toThrow(/is not a HEX color/)
    expect(() => readColor('abcde')).toThrow(/is not a HEX color/)
    expect(() => readColor('rgb(300, 0, 0)')).toThrow(/is not an RGB color/)
    expect(() => readColor('hsl(32, 100%)')).toThrow(/is not an HSL color/)
    expect(() => readColor('oklch(120% 0 0)')).toThrow(/is not an OKLCH color/)
  })
})

describe('writeColor', () => {
  it('writes a color in the notation asked for', () => {
    const color = readHex('#ff8800')
    expect(FORMAT_FIELD.data.map(({ value }) => writeColor(color, value))).toEqual([
      '#ff8800',
      'rgb(255, 136, 0)',
      'hsl(32, 100%, 50%)',
      'oklch(74.42% 0.18117 56.46)',
    ])
    expect(FORMAT_FIELD.data.map(({ value }) => value)).toContain(FORMAT_FIELD.default)
  })
})

describe('mix and over', () => {
  it('mixes two colors part by part', () => {
    const [black, white] = [readHex('#000'), readHex('#fff')]
    expect(writeHex(mix(black, white, 0))).toBe('#000000')
    expect(writeHex(mix(black, white, 0.5))).toBe('#808080')
    expect(writeHex(mix(black, white, 1))).toBe('#ffffff')
    expect(writeHex(mix(readHex('#ff0000'), readHex('#0000ff80'), 0.5))).toBe('#800080c0')
    expect(mix({ r: 0, g: 0, b: 0 }, { r: 1, g: 1, b: 1 }, 0.25)).toEqual({
      r: 0.25,
      g: 0.25,
      b: 0.25,
      alpha: 1,
    })
  })

  it('lays a see-through color on a solid one', () => {
    expect(writeHex(over(readHex('#00000080'), readHex('#ffffff')))).toBe('#7f7f7f')
    expect(writeHex(over(readHex('#ff8800'), readHex('#000000')))).toBe('#ff8800')
    expect(writeHex(over(readHex('#ff880000'), readHex('#1c7ed6')))).toBe('#1c7ed6')
    expect(writeHex(over({ r: 1, g: 0, b: 0 }, readHex('#ffffff')))).toBe('#ff0000')
  })
})

describe('the curve of sRGB', () => {
  it('goes both ways', () => {
    for (const stored of [0, 0.02, 0.04, 0.05, 0.2, 0.5, 1]) {
      expect(toStored(toLinear(stored))).toBeCloseTo(stored, 12)
    }
    expect(toLinear(0.5)).toBeCloseTo(0.21404114, 8)
  })
})

describe('readColorList', () => {
  const read = (text, most = 5) =>
    readColorList(text, most).map(({ color, name }) => [writeHex(color), name])

  it('reads a color on each line, with the name after it', () => {
    expect(
      read(
        '#1c7ed6 Brand blue\n\n  fff\nrgb(255, 136, 0): Orange\nhsl(0 0% 0% / 0.5), Shadow\n#f80;',
      ),
    ).toEqual([
      ['#1c7ed6', 'Brand blue'],
      ['#ffffff', '#ffffff'],
      ['#ff8800', 'Orange'],
      ['#00000080', 'Shadow'],
      ['#ff8800', '#ff8800'],
    ])
  })

  it('does not take the start of a word for a HEX color', () => {
    expect(() => read('#fff\nbeige')).toThrow(/^Line 2 must be a color such as #1c7ed6/)
    expect(() => read('be Off')).toThrow(/“be” is not a HEX color/)
    expect(read('fade Out')).toEqual([['#ffaaddee', 'Out']])
  })

  it('wants at least one color and no more than the tool takes', () => {
    expect(() => read(' \n\n')).toThrow('Enter at least one color, such as #1c7ed6.')
    expect(() => read('#000\n#111\n#222', 2)).toThrow('That is 3 colors; this tool takes up to 2.')
    expect(read('#000\n#111', 2)).toHaveLength(2)
  })
})
