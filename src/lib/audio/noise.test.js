import { describe, expect, it } from 'vitest'
import { seededRandom } from '#lib/crypto/random.js'
import {
  BROWN_LEVEL_BELOW,
  NOISE_COLORS,
  NOISE_LOOP,
  NOISE_VOLUME,
  SLEEP_FADE,
  SLEEP_FIELD,
  noiseSamples,
  setLoudness,
  sleepEnd,
} from './noise.js'

const RATE = 48000

/** The power at each frequency of 2^n samples (a plain radix-2 Fourier transform). */
function spectrum(samples) {
  const size = samples.length
  const re = Float64Array.from(samples)
  const im = new Float64Array(size)
  for (let i = 1, j = 0; i < size; i++) {
    let bit = size >> 1
    for (; j & bit; bit >>= 1) j ^= bit
    j ^= bit
    if (i < j) [re[i], re[j]] = [re[j], re[i]]
  }
  for (let width = 2; width <= size; width *= 2) {
    const angle = (-2 * Math.PI) / width
    for (let start = 0; start < size; start += width) {
      for (let k = 0; k < width / 2; k++) {
        const cos = Math.cos(angle * k)
        const sin = Math.sin(angle * k)
        const a = start + k
        const b = a + width / 2
        const x = re[b] * cos - im[b] * sin
        const y = re[b] * sin + im[b] * cos
        re[b] = re[a] - x
        im[b] = im[a] - y
        re[a] += x
        im[a] += y
      }
    }
  }
  return re.subarray(0, size / 2).map((value, i) => value * value + im[i] * im[i])
}

/** How many decibels the power per hertz changes with each octave, from `low` hertz up. */
function slope(samples, low, octaves) {
  const size = 2 ** 17
  const power = spectrum(samples.subarray(0, size))
  const hertz = RATE / size
  const levels = []
  for (let octave = 0; octave < octaves; octave++) {
    const from = Math.round((low * 2 ** octave) / hertz)
    const to = Math.round((low * 2 ** (octave + 1)) / hertz)
    let sum = 0
    for (let i = from; i < to; i++) sum += power[i]
    levels.push(10 * Math.log10(sum / (to - from)))
  }
  // The line of best fit through the levels of the octaves.
  const mean = levels.reduce((a, b) => a + b) / octaves
  const middle = (octaves - 1) / 2
  let up = 0
  let down = 0
  levels.forEach((level, i) => {
    up += (i - middle) * (level - mean)
    down += (i - middle) ** 2
  })
  return up / down
}

const rms = (samples) => Math.sqrt(samples.reduce((sum, s) => sum + s * s, 0) / samples.length)
const peak = (samples) => samples.reduce((most, s) => Math.max(most, Math.abs(s)), 0)

describe('noiseSamples', () => {
  const made = Object.fromEntries(
    Object.keys(NOISE_COLORS).map((color) => [
      color,
      noiseSamples(color, 4, RATE, seededRandom(7)),
    ]),
  )

  it('makes as many samples as the seconds ask for', () => {
    expect(made.white).toBeInstanceOf(Float32Array)
    expect(made.white).toHaveLength(4 * RATE)
    expect(noiseSamples('pink', 0.5, 44100, seededRandom(1))).toHaveLength(22050)
  })

  it('falls with frequency as the color says', () => {
    expect(slope(made.white, 100, 6)).toBeCloseTo(NOISE_COLORS.white.slope, 0)
    expect(Math.abs(slope(made.pink, 100, 6) - NOISE_COLORS.pink.slope)).toBeLessThan(0.4)
    expect(Math.abs(slope(made.brown, 200, 5) - NOISE_COLORS.brown.slope)).toBeLessThan(0.4)
  })

  it('keeps brown noise level below the frequency no speaker plays', () => {
    const long = noiseSamples('brown', 6, RATE, seededRandom(3))
    expect(Math.abs(slope(long, 2.5, 3))).toBeLessThan(1.5)
    expect(BROWN_LEVEL_BELOW).toBe(40)
  })

  it('is equally loud in every color, and never over full scale', () => {
    for (const samples of Object.values(made)) {
      expect(rms(samples)).toBeCloseTo(0.18, 3)
      expect(peak(samples)).toBeLessThanOrEqual(0.99)
      expect(Math.abs(samples.reduce((a, b) => a + b) / samples.length)).toBeLessThan(0.02)
    }
  })

  it('turns a piece down when a peak would go over full scale', () => {
    // One loud sample among silence: at the shared loudness it would be 1.8.
    const samples = setLoudness(Float32Array.from({ length: 100 }, (_, i) => (i === 50 ? 0.5 : 0)))
    expect(peak(samples)).toBeCloseTo(0.99, 5)
    expect(rms(samples)).toBeCloseTo(0.099, 3)
  })

  it('runs from its end into its start without a jump', () => {
    for (const color of ['pink', 'brown']) {
      const samples = made[color]
      let step = 0
      for (let i = 1; i < samples.length; i++)
        step = Math.max(step, Math.abs(samples[i] - samples[i - 1]))
      expect(Math.abs(samples[0] - samples.at(-1))).toBeLessThanOrEqual(step)
    }
    // The seam is as loud as the rest: the fade keeps the power level.
    const seam = made.white.subarray(0, 4800)
    expect(rms(seam)).toBeCloseTo(0.18, 1)
  })

  it('gives the same samples for the same seed and others for another', () => {
    expect(noiseSamples('pink', 0.1, RATE, seededRandom(7))).toEqual(
      noiseSamples('pink', 0.1, RATE, seededRandom(7)),
    )
    expect(noiseSamples('pink', 0.1, RATE, seededRandom(8))).not.toEqual(
      noiseSamples('pink', 0.1, RATE, seededRandom(7)),
    )
  })
})

describe('sleepEnd', () => {
  it('says when a noise stops by itself', () => {
    expect(sleepEnd(1000, '0')).toBeNull()
    expect(sleepEnd(1000, '15')).toBe(901_000)
    expect(SLEEP_FIELD.data.map(({ value }) => sleepEnd(0, value))).toEqual([
      null,
      900_000,
      1_800_000,
      2_700_000,
      3_600_000,
      7_200_000,
      28_800_000,
    ])
    expect(SLEEP_FIELD.default).toBe('0')
    expect([NOISE_LOOP, NOISE_VOLUME, SLEEP_FADE]).toEqual([10, 60, 5])
  })
})
