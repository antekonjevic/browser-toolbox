import { describe, expect, it } from 'vitest'
import { ToolError } from '#toolkit/tool-error.js'
import {
  DTMF_COLUMNS,
  DTMF_MOST_KEYS,
  DTMF_PAD,
  DTMF_ROWS,
  dtmfPlan,
  dtmfSamples,
  dtmfTones,
  readDtmf,
} from './dtmf.js'

/** How strongly one frequency sounds in samples (Goertzel), as the amplitude of its sine. */
function strength(samples, frequency, sampleRate) {
  const k = (2 * Math.PI * frequency) / sampleRate
  let re = 0
  let im = 0
  samples.forEach((sample, i) => {
    re += sample * Math.cos(k * i)
    im += sample * Math.sin(k * i)
  })
  return (2 * Math.hypot(re, im)) / samples.length
}

describe('dtmfTones', () => {
  it('gives the two frequencies of each key, as the standard has them', () => {
    expect(dtmfTones('1')).toEqual([697, 1209])
    expect(dtmfTones('5')).toEqual([770, 1336])
    expect(dtmfTones('9')).toEqual([852, 1477])
    expect(dtmfTones('0')).toEqual([941, 1336])
    expect(dtmfTones('*')).toEqual([941, 1209])
    expect(dtmfTones('#')).toEqual([941, 1477])
    expect(dtmfTones('A')).toEqual([697, 1633])
    expect(dtmfTones('D')).toEqual([941, 1633])
  })

  it('has sixteen keys, each with its own pair', () => {
    const pairs = DTMF_PAD.flat().map((key) => dtmfTones(key).join('+'))
    expect(new Set(pairs).size).toBe(16)
    expect(DTMF_ROWS).toHaveLength(4)
    expect(DTMF_COLUMNS).toHaveLength(4)
  })

  it('knows no other keys', () => {
    expect(dtmfTones('E')).toBeNull()
    expect(dtmfTones(',')).toBeNull()
    expect(dtmfTones('')).toBeNull()
  })
})

describe('readDtmf', () => {
  it('reads the keys and skips what phone numbers are written with', () => {
    expect(readDtmf('555-0123')).toEqual([...'5550123'])
    expect(readDtmf('+1 (555) 010.9999 / 2')).toEqual([...'155501099992'])
    expect(readDtmf('*69#')).toEqual([...'*69#'])
    expect(readDtmf('a b\tc\nd')).toEqual(['A', 'B', 'C', 'D'])
  })

  it('reads a comma as a pause', () => {
    expect(readDtmf('9,555')).toEqual(['9', ',', '5', '5', '5'])
  })

  it('says which sign is not a key', () => {
    expect(() => readDtmf('555-FILM')).toThrow(ToolError)
    expect(() => readDtmf('555-FILM')).toThrow('\u{201c}F\u{201d} is not a key. The only letters')
    expect(() => readDtmf('12x')).toThrow('\u{201c}x\u{201d} is not a key. The only letters')
    expect(() => readDtmf('12!')).toThrow('\u{201c}!\u{201d} is not a key. Use the digits')
    expect(() => readDtmf('1\u{1f600}')).toThrow(
      '\u{201c}\u{1f600}\u{201d} is not a key. Use the digits',
    )
    expect(() => readDtmf('stra\u{df}e')).toThrow('\u{201c}s\u{201d} is not a key')
  })

  it('asks for keys when there are none', () => {
    expect(() => readDtmf('')).toThrow('Type the keys to play')
    expect(() => readDtmf(' - ')).toThrow('Type the keys to play')
    expect(() => readDtmf(',,')).toThrow('Type the keys to play')
  })

  it('stops at a length nobody dials', () => {
    expect(readDtmf('1'.repeat(DTMF_MOST_KEYS))).toHaveLength(DTMF_MOST_KEYS)
    expect(() => readDtmf('1'.repeat(DTMF_MOST_KEYS + 1))).toThrow('That is 201 keys')
  })
})

describe('dtmfPlan', () => {
  it('lays the tones out one after the other, with a gap between them', () => {
    const { tones, seconds } = dtmfPlan(['1', '2', '#'], { tone: 100, gap: 50 })
    expect(tones.map(({ key, low, high }) => [key, low, high])).toEqual([
      ['1', 697, 1209],
      ['2', 697, 1336],
      ['#', 941, 1477],
    ])
    expect(tones.map(({ start }) => start)).toEqual([0, 0.15, 0.3])
    expect(tones[2].end).toBeCloseTo(0.4)
    expect(seconds).toBeCloseTo(0.4)
  })

  it('waits a second at a comma', () => {
    const { tones, seconds } = dtmfPlan([',', '1', ',', '2', ','], { tone: 100, gap: 100 })
    expect(tones.map(({ start }) => start)).toEqual([1, 2.2])
    expect(seconds).toBeCloseTo(3.3)
  })
})

describe('dtmfSamples', () => {
  const RATE = 8000

  it('sounds the two frequencies of a key and no others', () => {
    const samples = dtmfSamples(dtmfPlan(['5'], { tone: 200, gap: 0 }), RATE)
    expect(samples).toHaveLength(1600)
    expect(strength(samples, 770, RATE)).toBeCloseTo(0.45, 1)
    expect(strength(samples, 1336, RATE)).toBeCloseTo(0.45, 1)
    for (const other of [697, 852, 941, 1209, 1477, 1633]) {
      expect(strength(samples, other, RATE)).toBeLessThan(0.03)
    }
  })

  it('stays within full scale, and starts and ends softly', () => {
    const samples = dtmfSamples(dtmfPlan([...'159D'], { tone: 80, gap: 40 }), 44100)
    expect(samples.reduce((most, s) => Math.max(most, Math.abs(s)), 0)).toBeLessThanOrEqual(0.9)
    expect(Math.abs(samples[0])).toBeLessThan(0.02)
    expect(Math.abs(samples.at(-1))).toBeLessThan(0.02)
  })

  it('is silent in the gaps and the pauses', () => {
    const plan = dtmfPlan(['1', ',', '2'], { tone: 100, gap: 100 })
    const samples = dtmfSamples(plan, RATE)
    expect(samples).toHaveLength(Math.ceil(plan.seconds * RATE))
    expect(samples.subarray(800, 9600).every((sample) => sample === 0)).toBe(true)
    expect(strength(samples.subarray(9600), 1336, RATE)).toBeGreaterThan(0.4)
  })
})
