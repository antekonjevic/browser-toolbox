import { describe, expect, it } from 'vitest'
import {
  HIGHEST,
  LOWEST,
  PAN,
  SIDE_FIELD,
  SLIDER_STEPS,
  START_FREQUENCY,
  START_VOLUME,
  WAVE_FIELD,
  describeTone,
  frequencyText,
  outputs,
  readFrequency,
  sliderFrequency,
  sliderPosition,
  wavelengthText,
} from './tool.js'

describe('tone generator', () => {
  it('reads a frequency as people type it', () => {
    expect(readFrequency('440')).toEqual({ frequency: 440 })
    expect(readFrequency(' 1,000 ')).toEqual({ frequency: 1000 })
    expect(readFrequency('261.63')).toEqual({ frequency: 261.63 })
    expect(readFrequency(String(LOWEST))).toEqual({ frequency: 1 })
    expect(readFrequency(String(HIGHEST))).toEqual({ frequency: 22000 })
  })

  it('says what is wrong with anything else', () => {
    expect(readFrequency('')).toEqual({ error: 'Type a frequency in hertz, such as 440.' })
    expect(readFrequency('high')).toEqual({ error: 'Enter a number.' })
    expect(readFrequency('0')).toEqual({ error: 'Enter a number from 1 to 22000.' })
    expect(readFrequency('30000')).toEqual({ error: 'Enter a number from 1 to 22000.' })
    expect(readFrequency('-440')).toEqual({ error: 'Enter a number from 1 to 22000.' })
  })

  it('lays the slider over what people hear, evenly by pitch', () => {
    expect(sliderFrequency(0)).toBe(20)
    expect(sliderFrequency(SLIDER_STEPS)).toBe(20000)
    expect(sliderFrequency(200)).toBe(200)
    expect(sliderFrequency(400)).toBe(2000)
    expect(sliderFrequency(300)).toBe(632)
  })

  it('finds the place of a frequency on the slider, and its ends for what lies outside', () => {
    expect(sliderPosition(20)).toBe(0)
    expect(sliderPosition(20000)).toBe(SLIDER_STEPS)
    expect(sliderPosition(2000)).toBe(400)
    expect(sliderPosition(START_FREQUENCY)).toBe(268)
    expect(sliderPosition(1)).toBe(0)
    expect(sliderPosition(22000)).toBe(SLIDER_STEPS)
  })

  it('keeps every step of the slider: the arrow keys never get stuck', () => {
    for (let position = 0; position <= SLIDER_STEPS; position++) {
      expect(sliderPosition(sliderFrequency(position))).toBe(position)
    }
  })

  it('writes a frequency and the length of its wave', () => {
    expect(frequencyText(440)).toBe('440 Hz')
    expect(frequencyText(1000)).toBe('1,000 Hz')
    expect(frequencyText(261.63)).toBe('261.63 Hz')
    expect(wavelengthText(440)).toBe('78 cm')
    expect(wavelengthText(1000)).toBe('34.3 cm')
    expect(wavelengthText(16000)).toBe('2.14 cm')
    expect(wavelengthText(343)).toBe('1 m')
    expect(wavelengthText(25)).toBe('13.7 m')
    expect(wavelengthText(1)).toBe('343 m')
  })

  it('describes a tone', () => {
    expect(describeTone(440)).toEqual({ note: 'A4', wavelength: '78 cm' })
    expect(describeTone(1000)).toEqual({ note: 'B5 + 21 cents', wavelength: '34.3 cm' })
    expect(outputs.map(({ id }) => id)).toEqual(['note', 'wavelength'])
  })

  it('offers the four waves of the sound system and the two speakers', () => {
    expect(WAVE_FIELD.data.map(({ value }) => value)).toEqual([
      'sine',
      'square',
      'triangle',
      'sawtooth',
    ])
    expect(SIDE_FIELD.data.map(({ value }) => PAN[value])).toEqual([-1, 0, 1])
    expect(START_VOLUME).toBe(40)
  })
})
