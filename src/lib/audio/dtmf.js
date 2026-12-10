// The tones of a phone keypad (DTMF): every key sounds two frequencies at
// once, one for its row and one for its column.
import { ToolError } from '#toolkit/tool-error.js'

export const DTMF_ROWS = [697, 770, 852, 941]
export const DTMF_COLUMNS = [1209, 1336, 1477, 1633]

/** The keys as they lie on the keypad; the fourth column is not on most phones. */
export const DTMF_PAD = [
  ['1', '2', '3', 'A'],
  ['4', '5', '6', 'B'],
  ['7', '8', '9', 'C'],
  ['*', '0', '#', 'D'],
]

/** A comma in a sequence is a silence of this many seconds, as in a dial string. */
export const DTMF_PAUSE = 1

export const DTMF_MOST_KEYS = 200

// What people write between the digits of a phone number.
const SKIPPED = /[\s\-().+/]/

/** The two frequencies of a key, lower first, or null for anything that is no key. */
export function dtmfTones(key) {
  const row = DTMF_PAD.findIndex((keys) => keys.includes(key))
  if (row === -1) return null
  return [DTMF_ROWS[row], DTMF_COLUMNS[DTMF_PAD[row].indexOf(key)]]
}

/**
 * The keys in a typed sequence such as "555-1234" or "1, 2 # a": keys, and ","
 * for a pause. What phone numbers are written with besides (spaces, dashes,
 * dots, brackets, a plus sign) is skipped.
 */
export function readDtmf(text) {
  const keys = []
  for (const sign of text) {
    if (SKIPPED.test(sign)) continue
    const key = sign.toUpperCase()
    if (key !== ',' && !dtmfTones(key)) {
      throw new ToolError(
        /^[E-Z]$/.test(key)
          ? `\u{201c}${sign}\u{201d} is not a key. The only letters among the tones are A, B, C and D.`
          : `\u{201c}${sign}\u{201d} is not a key. Use the digits, *, #, the letters A to D, and a comma for a pause.`,
      )
    }
    keys.push(key)
  }
  if (!keys.some((key) => key !== ',')) {
    throw new ToolError('Type the keys to play, such as 555-0123, or press them on the keypad.')
  }
  if (keys.length > DTMF_MOST_KEYS) {
    throw new ToolError(`That is ${keys.length} keys. This page plays ${DTMF_MOST_KEYS} at most.`)
  }
  return keys
}

/**
 * When each key of a sequence sounds: [{ key, low, high, start, end }] in
 * seconds, and the length of the whole. `tone` and `gap` are in milliseconds;
 * the last tone has no gap after it.
 */
export function dtmfPlan(keys, { tone, gap }) {
  const tones = []
  let at = 0
  for (const key of keys) {
    if (key === ',') {
      at += DTMF_PAUSE
      continue
    }
    const [low, high] = dtmfTones(key)
    tones.push({ key, low, high, start: at, end: at + tone / 1000 })
    at += (tone + gap) / 1000
  }
  const end = tones.at(-1).end
  return { tones, seconds: Math.max(end, at - gap / 1000) }
}

// Each of the two tones at this share of full scale, so their sum stays below it.
const LEVEL = 0.45
// A tone that starts or ends at once clicks: it comes and goes over this long.
const RAMP = 0.002

/** A plan as sound: samples between -1 and 1 at the given rate. */
export function dtmfSamples({ tones, seconds }, sampleRate) {
  const samples = new Float32Array(Math.ceil(seconds * sampleRate))
  const ramp = RAMP * sampleRate
  for (const { low, high, start, end } of tones) {
    const from = Math.round(start * sampleRate)
    const count = Math.round(end * sampleRate) - from
    for (let i = 0; i < count; i++) {
      const edge = Math.min(1, (i + 1) / ramp, (count - i) / ramp)
      const turn = (2 * Math.PI * i) / sampleRate
      samples[from + i] = LEVEL * edge * (Math.sin(turn * low) + Math.sin(turn * high))
    }
  }
  return samples
}
