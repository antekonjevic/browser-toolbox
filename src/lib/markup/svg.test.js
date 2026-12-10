import { describe, expect, it } from 'vitest'
import { hexColor, smoothCurves, svgDataUri, svgNumber } from './svg.js'

describe('svgDataUri', () => {
  it('percent-encodes the document', () => {
    expect(svgDataUri('<svg fill="#fff">é</svg>')).toBe(
      'data:image/svg+xml,%3Csvg%20fill%3D%22%23fff%22%3E%C3%A9%3C%2Fsvg%3E',
    )
  })
})

describe('svgNumber', () => {
  it('keeps at most three decimals', () => {
    expect(svgNumber(1 / 3)).toBe('0.333')
    expect(svgNumber(2.5)).toBe('2.5')
    expect(svgNumber(10)).toBe('10')
  })
})

describe('hexColor', () => {
  it('reads three or six digits, with or without the #', () => {
    expect(hexColor('#1C7ED6', 'The background')).toBe('#1c7ed6')
    expect(hexColor(' fa0 ', 'The background')).toBe('#ffaa00')
    expect(hexColor('000000', 'The background')).toBe('#000000')
  })

  it('refuses anything else', () => {
    for (const text of ['', 'red', '#12', '#12345', '#1234567', 'rgb(0,0,0)', '#gggggg']) {
      expect(() => hexColor(text, 'The text color')).toThrow(
        'The text color must be a hex color such as #1c7ed6.',
      )
    }
  })
})

describe('smoothCurves', () => {
  it('draws a curve to each next point of an open line', () => {
    const curves = smoothCurves([
      [0, 0],
      [60, 60],
      [120, 0],
    ])
    // The line leaves the first point toward the second, and is level at the top.
    expect(curves).toBe('C10 10 40 60 60 60 C80 60 110 10 120 0')
  })

  it('comes back to the first point of a closed line', () => {
    const curves = smoothCurves(
      [
        [0, 0],
        [60, 0],
        [60, 60],
        [0, 60],
      ],
      true,
    )
    expect(curves.split(' C')).toHaveLength(4)
    expect(curves).toMatch(/^C10 -10 50 -10 60 0 /)
    expect(curves).toMatch(/ 0 0$/)
  })

  it('draws a straight line between two points', () => {
    expect(
      smoothCurves([
        [0, 0],
        [30, 60],
      ]),
    ).toBe('C5 10 25 50 30 60')
  })
})
