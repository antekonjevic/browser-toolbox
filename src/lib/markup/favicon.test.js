import { describe, expect, it } from 'vitest'
import { characters, faviconLink, faviconSvg } from './favicon.js'

describe('faviconSvg', () => {
  it('draws the text alone', () => {
    expect(faviconSvg({ text: '🚀', fontSize: 52 })).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"><text x="32" y="32" dy="0.35em" text-anchor="middle" font-size="52">🚀</text></svg>',
    )
  })

  it('draws a background in one of three shapes', () => {
    const icon = (shape) =>
      faviconSvg({ text: 'A&B', fontSize: 30, style: 'fill="#fff"', background: '#1c7ed6', shape })
    expect(icon('square')).toContain('<rect width="64" height="64" fill="#1c7ed6"/>')
    expect(icon('rounded')).toContain('<rect width="64" height="64" rx="14" fill="#1c7ed6"/>')
    expect(icon('circle')).toContain('<circle cx="32" cy="32" r="32" fill="#1c7ed6"/>')
    expect(icon('circle')).toContain('font-size="30" fill="#fff">A&amp;B</text>')
  })
})

describe('faviconLink', () => {
  it('holds the whole icon in the address', () => {
    expect(faviconLink('<svg fill="#fff"/>')).toBe(
      '<link rel="icon" href="data:image/svg+xml,%3Csvg%20fill%3D%22%23fff%22%2F%3E">',
    )
  })
})

describe('characters', () => {
  it('counts what a reader sees as one character', () => {
    expect(characters('ab')).toEqual(['a', 'b'])
    expect(characters('👍🏽')).toHaveLength(1)
    expect(characters('👨‍👩‍👧')).toHaveLength(1)
    expect(characters('🇭🇷é')).toHaveLength(2)
    expect(characters('')).toEqual([])
  })
})
