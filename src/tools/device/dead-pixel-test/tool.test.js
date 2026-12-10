import { describe, expect, it } from 'vitest'
import { COLORS, announce, examples, step } from './tool.js'

describe('step', () => {
  it.each(examples)('$key at color $from leads to $to', ({ from, key, to }) => {
    expect(step(from, key)).toBe(to)
  })
})

describe('the colors', () => {
  it('are plain, full colors with a name each', () => {
    expect(COLORS.map((color) => color.name)).toEqual([
      'Black',
      'White',
      'Red',
      'Green',
      'Blue',
      'Gray',
    ])
    for (const color of COLORS) {
      expect(color.value).toMatch(/^#[0-9a-f]{6}$/)
      expect(color.shows.length).toBeGreaterThan(10)
    }
  })

  it('are told to a screen reader', () => {
    expect(announce(0)).toBe('Black, color 1 of 6. Space shows the next, Escape ends the test.')
    expect(announce(5)).toMatch(/^Gray, color 6 of 6\./)
  })
})
