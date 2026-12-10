import { describe, expect, it } from 'vitest'
import { defaultValues } from '#toolkit/fields.js'
import { colorConverter } from './converter.js'

const NAMES = ['hex', 'rgb', 'hsl', 'oklch']
const ORANGE = {
  hex: '#ff8800',
  rgb: 'rgb(255, 136, 0)',
  hsl: 'hsl(32, 100%, 50%)',
  oklch: 'oklch(74.42% 0.18117 56.46)',
}
const run = (from, to, input, options) => {
  const tool = colorConverter(from, to)
  return tool.run(input, { ...defaultValues(tool.options), ...options })
}

describe('colorConverter', () => {
  it.each(NAMES.flatMap((from) => NAMES.filter((to) => to !== from).map((to) => [from, to])))(
    'converts %s to %s, a color on each line',
    (from, to) => {
      expect(run(from, to, `${ORANGE[from]}\n\n  ${ORANGE[from]};`)).toBe(
        `${ORANGE[to]}\n\n${ORANGE[to]}`,
      )
    },
  )

  it('names its boxes and offers the options of what it writes', () => {
    const tool = colorConverter('hex', 'rgb')
    expect(tool.inputLabel).toBe('HEX colors')
    expect(tool.outputLabel).toBe('RGB colors')
    expect(tool.options.map((option) => option.id)).toEqual(['syntax'])
    expect(colorConverter('rgb', 'hex').options.map((option) => option.id)).toEqual(['upper'])
    expect(colorConverter('hex', 'oklch').options.map((option) => option.id)).toEqual(['lightness'])
    expect(colorConverter('oklch', 'hsl').options.map((option) => option.id)).toEqual([
      'syntax',
      'mark',
    ])
  })

  it('follows the options', () => {
    expect(run('rgb', 'hex', '255, 136, 0,', { upper: true })).toBe('#FF8800')
    expect(run('hex', 'rgb', '#ff880080', { syntax: 'spaces' })).toBe('rgb(255 136 0 / 0.5)')
    expect(run('hex', 'hsl', '#ff880080', { syntax: 'spaces' })).toBe('hsl(32 100% 50% / 0.5)')
    expect(run('hex', 'oklch', '#ff8800', { lightness: 'number' })).toBe(
      'oklch(0.7442 0.18117 56.46)',
    )
  })

  it('marks a color that sRGB cannot show, unless told not to', () => {
    const input = 'oklch(70% 0.4 150)\noklch(74.42% 0.1812 56.46)'
    expect(run('oklch', 'hex', input)).toBe(
      '#00be58 /* outside sRGB: the nearest color */\n#ff8800',
    )
    expect(run('oklch', 'hex', input, { mark: false })).toBe('#00be58\n#ff8800')
  })

  it('names the line of a color it cannot read', () => {
    expect(() => run('hex', 'rgb', '#ff8800\nrgb(1, 2, 3)')).toThrow(
      'Line 2: “rgb(1, 2, 3)” is not a HEX color',
    )
  })

  it('refuses a line that is too long to be a color, without reading it', () => {
    const start = performance.now()
    expect(() => run('rgb', 'hex', `0, 0, 0\n${'0'.repeat(30_000)}x`)).toThrow(
      'Line 2: This line has 30001 characters, too many for a color. Write one color on each line.',
    )
    expect(performance.now() - start).toBeLessThan(500)
    expect(run('rgb', 'hex', `rgb(${' '.repeat(180)}255, 136, 0)`)).toBe('#ff8800')
  })

  it('gives the colors of an output for showing', () => {
    const tool = colorConverter('oklch', 'rgb')
    const output = run('oklch', 'rgb', 'oklch(70% 0.4 150)\n\noklch(74.42% 0.1812 56.46 / 0.5)')
    expect(tool.swatches(output)).toEqual(['#00be58', '#ff880080'])
    expect(tool.swatches('')).toEqual([])
    expect(colorConverter('hex', 'oklch').swatches('oklch(74.42% 0.1812 56.46)')).toEqual([
      '#ff8800',
    ])
    expect(colorConverter('rgb', 'hex').swatches('#f80\n'.repeat(100))).toHaveLength(60)
  })
})
