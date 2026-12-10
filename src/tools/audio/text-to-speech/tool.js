// Reading a text aloud: the settings of the page and what it says while it reads.
import { speechParts } from '#lib/audio/speech.js'
import { formatNumber } from '#toolkit/format.js'
import { ToolError } from '#toolkit/tool-error.js'

export const TEXT_FIELD = {
  id: 'text',
  type: 'textarea',
  label: 'Text to read aloud',
  placeholder: 'Type or paste a text here.',
  rows: 6,
}

export const MOST_TEXT = 100_000

/** The speed and the pitch as the browser counts them: 1 is how the voice was made. */
export const SPEED = { min: 0.5, max: 2, step: 0.1, start: 1 }
export const PITCH = { min: 0, max: 2, step: 0.1, start: 1 }
export const START_VOLUME = 100

export const NO_SPEECH = 'This browser cannot read text aloud.'
export const NO_VOICE =
  'This browser offers no voice that speaks on the device itself. Voices that send the text to a server to be spoken are not used here.'

/** A text as the pieces to read one after the other (see speechParts). */
export function readText(text) {
  if (text.trim() === '') throw new ToolError('Type or paste the text to read aloud.')
  if (text.length > MOST_TEXT) {
    throw new ToolError(
      `That is ${formatNumber(text.length)} characters. This page reads ${formatNumber(MOST_TEXT)} at most.`,
    )
  }
  return speechParts(text)
}

export const speedText = (speed) => (speed === 1 ? 'Normal' : `${formatNumber(speed, 1)}×`)

export const pitchText = (pitch) =>
  pitch === 1 ? 'Normal' : `${pitch < 1 ? 'Lower' : 'Higher'} (${formatNumber(pitch, 1)})`

/** "Reading part 2 of 5" */
export const progressText = (index, count) =>
  count === 1 ? 'Reading' : `Reading part ${index + 1} of ${count}`

/** The text with the piece that is being read marked, for the Highlights view. */
export function markedText(text, parts, index) {
  const { start, end } = parts[index]
  return [
    { text: text.slice(0, start) },
    { text: text.slice(start, end), mark: 'Being read' },
    { text: text.slice(end) },
  ].filter((part) => part.text !== '')
}

/** What to tell the reader when the voice fails; `code` is the browser's name for the failure. */
export function voiceProblem(code) {
  if (code === 'not-allowed') {
    return 'The browser did not let this page speak. Press Read aloud again.'
  }
  if (code === 'voice-unavailable' || code === 'language-unavailable') {
    return 'This voice is not there any more. Choose another one.'
  }
  return `The voice stopped (the browser calls it \u{201c}${code}\u{201d}). Try again, or choose another voice.`
}
