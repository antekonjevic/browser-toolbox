// Musical notes in equal temperament, tuned to A4 = 440 Hz.

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const A4 = 440
// A4 is note 69 in MIDI numbering, where note 0 is C-1.
const A4_NUMBER = 69

/**
 * The note nearest to a frequency: its name with the octave ("A4"), its exact
 * frequency, and how many cents the given frequency lies above (+) or below (-)
 * it. A cent is a hundredth of a semitone.
 */
export function nearestNote(frequency) {
  const number = Math.round(A4_NUMBER + 12 * Math.log2(frequency / A4))
  const exact = A4 * 2 ** ((number - A4_NUMBER) / 12)
  // "|| 0" turns a negative zero into 0.
  const cents = Math.round(1200 * Math.log2(frequency / exact)) || 0
  const name = `${NAMES[((number % 12) + 12) % 12]}${Math.floor(number / 12) - 1}`
  return { name, frequency: exact, cents }
}

/** "A4", or "A4 + 12 cents" for a frequency that is off the note. */
export function noteText(frequency) {
  const { name, cents } = nearestNote(frequency)
  if (cents === 0) return name
  const size = Math.abs(cents)
  return `${name} ${cents > 0 ? '+' : '\u{2212}'} ${size} ${size === 1 ? 'cent' : 'cents'}`
}
