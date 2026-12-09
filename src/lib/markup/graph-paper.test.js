import { describe, expect, it } from 'vitest'
import { graphPaperSvg, PAPER_SIZES } from './graph-paper.js'

const paper = (options) =>
  graphPaperSvg({ width: 20, height: 10, spacing: 5, color: '#888', ...options })
const count = (svg, pattern) => (svg.match(pattern) ?? []).length

describe('graphPaperSvg', () => {
  it('knows the paper sizes in millimetres', () => {
    expect(PAPER_SIZES.a4).toEqual([210, 297])
    expect(PAPER_SIZES.letter).toEqual([215.9, 279.4])
  })

  it('draws a square grid', () => {
    expect(paper({ pattern: 'squares' })).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 10" width="20mm" height="10mm">' +
        '<path d="M0 0V10M5 0V10M10 0V10M15 0V10M20 0V10M0 0H20M0 5H20M0 10H20" fill="none" stroke="#888" stroke-width="0.15"/></svg>',
    )
  })

  it('draws every so many lines heavier', () => {
    const svg = paper({ pattern: 'squares', heavyEvery: 2 })
    expect(svg).toContain(
      '<path d="M5 0V10M15 0V10M0 5H20" fill="none" stroke="#888" stroke-width="0.15"/>',
    )
    expect(svg).toContain(
      '<path d="M0 0V10M10 0V10M20 0V10M0 0H20M0 10H20" fill="none" stroke="#888" stroke-width="0.35"/>',
    )
  })

  it('centres a grid that does not fill the sheet', () => {
    const svg = graphPaperSvg({
      width: 23,
      height: 11,
      pattern: 'squares',
      spacing: 5,
      color: '#888',
    })
    expect(svg).toContain('viewBox="0 0 23 11" width="23mm" height="11mm"')
    expect(svg).toContain('M1.5 0.5V10.5')
    expect(svg).toContain('M1.5 10.5H21.5')
  })

  it('fits as many squares as the sheet holds, whatever the rounding', () => {
    // 190 / 5 is exactly 38, and 0.3 / 0.1 is a little less than 3 in floating point.
    const svg = graphPaperSvg({
      width: 0.3,
      height: 0.1,
      pattern: 'lines',
      spacing: 0.1,
      color: '#888',
    })
    expect(svg).toContain('M0 0H0.3M0 0.1H0.3')
    const grid = graphPaperSvg({
      width: 190,
      height: 5,
      pattern: 'squares',
      spacing: 5,
      color: '#888',
    })
    expect(count(grid, /V5/g)).toBe(39)
  })

  it('draws ruled lines', () => {
    expect(paper({ pattern: 'lines' })).toContain('<path d="M0 0H20M0 5H20M0 10H20" fill="none"')
    expect(paper({ pattern: 'lines', heavyEvery: 2 })).not.toContain('0.35')
  })

  it('draws dots where the lines of a grid would cross', () => {
    expect(paper({ pattern: 'dots' })).toContain(
      '<path d="M0 0H20.01M0 5H20.01M0 10H20.01" fill="none" stroke="#888" stroke-width="0.5" stroke-linecap="round" stroke-dasharray="0 5"/>',
    )
  })

  it('draws triangles of equal sides', () => {
    const svg = graphPaperSvg({
      width: 20,
      height: 20,
      pattern: 'isometric',
      spacing: 10,
      color: '#888',
    })
    // Columns are 8.66 apart: two fit, with 1.34 left on each side.
    expect(count(svg, /V20/g)).toBe(3)
    expect(svg).toContain('M1.34 0V20M10 0V20M18.66 0V20')
    // From a corner, a slanted line meets the next column half a row on.
    expect(svg).toContain('M1.34 0L18.66 10')
    expect(svg).toContain('M1.34 10L18.66 0')
    expect(svg).not.toMatch(/-\d/)
    expect(svg).not.toContain('NaN')
  })

  it('cuts slanted lines off at the top and bottom of the sheet', () => {
    const svg = graphPaperSvg({
      width: 30,
      height: 20,
      pattern: 'isometric',
      spacing: 10,
      color: '#888',
    })
    expect(count(svg, /V20/g)).toBe(4)
    // A line that starts a row above the sheet enters it two columns in.
    expect(svg).toContain('M19.33 0L27.99 5')
    expect(svg).toContain('M19.33 20L27.99 15')
    expect(svg).toContain('M2.01 20L27.99 5')
    expect(svg).not.toMatch(/-\d/)
    expect(svg).not.toContain('NaN')
  })
})
