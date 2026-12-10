// The tones of a phone keypad: the settings of the page, and a typed sequence
// as a plan to play and as a sound file.
import { dtmfPlan, dtmfSamples, dtmfTones, readDtmf } from '#lib/audio/dtmf.js'
import { wavBytes } from '#lib/audio/wav.js'
import { readFields } from '#toolkit/fields.js'
import { formatNumber } from '#toolkit/format.js'
import { ToolError } from '#toolkit/tool-error.js'

export const SEQUENCE_FIELD = {
  id: 'sequence',
  type: 'text',
  label: 'Keys to play',
  description:
    'Digits, *, #, A to D, and a comma for a pause of one second. Spaces, dashes, dots, slashes, brackets and + are skipped.',
  placeholder: '555-0123',
}

// Telephone equipment has to recognise a tone and a gap of 40 milliseconds
// (ITU-T Q.24); what is shorter may be missed, so the page does not make it.
const SHORTEST = 40

export const TONE_FIELD = {
  id: 'tone',
  type: 'number',
  label: 'Tone length',
  default: 150,
  min: SHORTEST,
  max: 2000,
  integer: true,
  suffix: ' ms',
}

export const GAP_FIELD = {
  id: 'gap',
  type: 'number',
  label: 'Gap between tones',
  default: 100,
  min: SHORTEST,
  max: 2000,
  integer: true,
  suffix: ' ms',
}

export const TIME_FIELDS = [TONE_FIELD, GAP_FIELD]

export const START_VOLUME = 50

/** A sequence is played, and saved, up to this many seconds. */
export const MOST_SECONDS = 120

/** The sound file has this many samples a second, as music does. */
export const WAV_RATE = 44100

/**
 * The two lengths as typed: { times: { tone, gap }, errors: {} } when both can
 * be read, else { errors } with a message for each field that cannot.
 */
export function readTimes(state) {
  const { values, errors, empty } = readFields(TIME_FIELDS, state)
  for (const id of empty) errors[id] = 'Enter a number.'
  return Object.keys(errors).length > 0 ? { errors } : { times: values, errors }
}

/** "5: 770 Hz + 1336 Hz" */
export function keyText(key) {
  const [low, high] = dtmfTones(key)
  return `${key}: ${low} Hz + ${high} Hz`
}

/**
 * A typed sequence as a plan (see dtmfPlan), with the keys it was read as.
 * Throws a ToolError for what is no key, and for a sequence that is too long.
 */
export function readSequence(text, times) {
  const keys = readDtmf(text)
  const plan = dtmfPlan(keys, times)
  if (plan.seconds > MOST_SECONDS) {
    throw new ToolError(
      `That would play for ${formatNumber(plan.seconds, 0)} seconds. This page plays ${MOST_SECONDS} at most: take fewer keys, or shorter tones and gaps.`,
    )
  }
  return { keys, plan }
}

/** "7 tones in 1.65 seconds" */
export function planText({ tones, seconds }) {
  const count = tones.length === 1 ? '1 tone' : `${tones.length} tones`
  return `${count} in ${formatNumber(seconds, 2)} ${seconds === 1 ? 'second' : 'seconds'}`
}

/** A sequence as a sound file: { bytes, name }. */
export function sequenceWav({ keys, plan }) {
  // A file name takes the digits and letters; * and # are not safe in one everywhere.
  const safe = keys.filter((key) => /[0-9A-D]/.test(key)).join('')
  return {
    bytes: wavBytes(dtmfSamples(plan, WAV_RATE), WAV_RATE),
    name: safe === '' ? 'dtmf.wav' : `dtmf-${safe.slice(0, 30)}.wav`,
  }
}
