import { describe, expect, it } from 'vitest'
import { decibelText, loudness, meterPercent, peakOf, toDecibels } from './level.js'

const sine = (amplitude, length = 480) =>
  Float32Array.from({ length }, (_, i) => amplitude * Math.sin((2 * Math.PI * i) / 48))

describe('loudness', () => {
  it('is the root mean square', () => {
    expect(loudness([0.5, -0.5, 0.5, -0.5])).toBe(0.5)
    expect(loudness([3, 4])).toBeCloseTo(Math.sqrt(12.5))
    // A sine wave: its height over the root of two.
    expect(loudness(sine(1))).toBeCloseTo(Math.SQRT1_2, 6)
    expect(loudness(sine(0.2))).toBeCloseTo(0.2 * Math.SQRT1_2, 6)
  })

  it('is nothing for silence and for no samples', () => {
    expect(loudness(new Float32Array(100))).toBe(0)
    expect(loudness([])).toBe(0)
  })
})

describe('peakOf', () => {
  it('is the largest distance from zero', () => {
    expect(peakOf([0.1, -0.7, 0.3])).toBe(0.7)
    expect(peakOf(sine(0.5))).toBeCloseTo(0.5, 6)
    expect(peakOf([])).toBe(0)
  })
})

describe('toDecibels', () => {
  it('counts down from full scale', () => {
    expect(toDecibels(1)).toBe(0)
    expect(toDecibels(0.1)).toBeCloseTo(-20)
    expect(toDecibels(0.5)).toBeCloseTo(-6.0206, 4)
    expect(toDecibels(2)).toBeCloseTo(6.0206, 4)
    expect(toDecibels(0)).toBe(-Infinity)
  })
})

describe('decibelText', () => {
  it('writes a real minus sign and one decimal place', () => {
    expect(decibelText(0.1)).toBe('\u{2212}20 dB')
    expect(decibelText(0.5)).toBe('\u{2212}6 dB')
    expect(decibelText(0.0675)).toBe('\u{2212}23.4 dB')
    expect(decibelText(2)).toBe('+6 dB')
  })

  it('knows full scale, nearly full scale and silence', () => {
    expect(decibelText(1)).toBe('0 dB')
    expect(decibelText(0.999)).toBe('0 dB')
    expect(decibelText(0)).toBe('Silence')
    expect(decibelText(NaN)).toBe('Silence')
  })
})

describe('meterPercent', () => {
  it('runs from the floor to full scale', () => {
    expect(meterPercent(1)).toBe(100)
    expect(meterPercent(0.001)).toBe(0)
    expect(meterPercent(0.0316)).toBe(50)
    expect(meterPercent(0.1)).toBe(67)
  })

  it('stays between empty and full', () => {
    expect(meterPercent(0)).toBe(0)
    expect(meterPercent(0.00001)).toBe(0)
    expect(meterPercent(4)).toBe(100)
  })

  it('takes another floor', () => {
    expect(meterPercent(0.1, -40)).toBe(50)
  })
})
