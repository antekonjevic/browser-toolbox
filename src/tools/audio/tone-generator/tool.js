// A steady tone of any pitch.
import { noteText } from '#lib/audio/notes.js'
import { parseNumber } from '#toolkit/fields.js'
import { formatNumber } from '#toolkit/format.js'

export const LOWEST = 1
export const HIGHEST = 22000
export const START_FREQUENCY = 440
export const START_VOLUME = 40

export const FREQUENCY_FIELD = {
  id: 'frequency',
  type: 'number',
  label: 'Frequency',
  description: 'From 1 to 22,000 Hz',
  suffix: ' Hz',
}

export const WAVE_FIELD = {
  id: 'wave',
  type: 'segmented',
  label: 'Wave',
  data: [
    { value: 'sine', label: 'Sine' },
    { value: 'square', label: 'Square' },
    { value: 'triangle', label: 'Triangle' },
    { value: 'sawtooth', label: 'Sawtooth' },
  ],
  default: 'sine',
}

export const SIDE_FIELD = {
  id: 'side',
  type: 'segmented',
  label: 'Speaker',
  data: [
    { value: 'left', label: 'Left' },
    { value: 'both', label: 'Both' },
    { value: 'right', label: 'Right' },
  ],
  default: 'both',
}

/** Where a tone sits between the speakers, as the sound system counts it. */
export const PAN = { left: -1, both: 0, right: 1 }

/** A typed frequency as { frequency }, or { error } with what to type instead. */
export function readFrequency(text) {
  const { value, error } = parseNumber(text, { min: LOWEST, max: HIGHEST })
  if (error) return { error }
  if (value === null) return { error: 'Type a frequency in hertz, such as 440.' }
  return { frequency: value }
}

// The slider runs over what people hear, and evenly by pitch: every step is
// the same musical distance, about a fifth of a semitone.
export const SLIDER_STEPS = 600
const SLIDER_LOW = 20
const SLIDER_HIGH = 20000

/** The frequency at a position of the slider, to three digits. */
export function sliderFrequency(position) {
  const exact = SLIDER_LOW * (SLIDER_HIGH / SLIDER_LOW) ** (position / SLIDER_STEPS)
  return Number(exact.toPrecision(3))
}

/** The position of the slider nearest to a frequency; its ends for what lies outside. */
export function sliderPosition(frequency) {
  const share = Math.log(frequency / SLIDER_LOW) / Math.log(SLIDER_HIGH / SLIDER_LOW)
  return Math.min(SLIDER_STEPS, Math.max(0, Math.round(share * SLIDER_STEPS)))
}

export const frequencyText = (frequency) => `${formatNumber(frequency, 2)} Hz`

// Metres a second in air at 20 degrees Celsius.
const SPEED_OF_SOUND = 343

/** The length of one wave in air, in the unit that reads best. */
export function wavelengthText(frequency) {
  const metres = SPEED_OF_SOUND / frequency
  const short = (value) => formatNumber(Number(value.toPrecision(3)), 2)
  return metres >= 1 ? `${short(metres)} m` : `${short(metres * 100)} cm`
}

export const outputs = [
  { id: 'note', label: 'Nearest note (A4 = 440 Hz)' },
  { id: 'wavelength', label: 'Wavelength in air at 20 °C' },
]

/** What there is to say about a tone of a frequency. */
export const describeTone = (frequency) => ({
  note: noteText(frequency),
  wavelength: wavelengthText(frequency),
})
