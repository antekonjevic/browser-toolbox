// A metronome: the settings of its page, and what it says about a tempo.
import { MOST_BEATS, TEMPO_LEAST, TEMPO_MOST, tempoName } from '#lib/audio/metronome.js'
import { parseNumber } from '#toolkit/fields.js'
import { formatNumber } from '#toolkit/format.js'

export const TEMPO_FIELD = {
  id: 'tempo',
  type: 'number',
  label: 'Tempo',
  description: `Beats a minute, from ${TEMPO_LEAST} to ${TEMPO_MOST}`,
  suffix: ' BPM',
}

export const BEATS_FIELD = {
  id: 'beats',
  type: 'select',
  label: 'Beats in a bar',
  data: Array.from({ length: MOST_BEATS }, (_, i) => ({
    value: String(i + 1),
    label: String(i + 1),
  })),
  default: '4',
}

export const ACCENT_FIELD = {
  id: 'accent',
  type: 'switch',
  label: 'Higher click on the first beat',
  default: true,
}

export const START_VOLUME = 70

/** A typed tempo as { tempo }, or { error } with what to type instead. */
export function readTempo(text) {
  const { value, error } = parseNumber(text, { min: TEMPO_LEAST, max: TEMPO_MOST })
  if (error) return { error }
  if (value === null) return { error: 'Type a tempo in beats a minute, such as 120.' }
  return { tempo: value }
}

// The page looks every few milliseconds for beats that fall soon, and hands
// them to the sound system, which plays each at its exact time. A page in the
// background is only woken about once a second, so it hands over further ahead.
export const LOOK_EVERY = 25
export const AHEAD_SHOWN = 0.2
export const AHEAD_HIDDEN = 2.5
/** The first beat comes this many seconds after Start. */
export const LEAD_IN = 0.1

export const outputs = [
  { id: 'name', label: 'Tempo name' },
  { id: 'beat', label: 'One beat lasts' },
  { id: 'bar', label: 'One bar lasts' },
]

const seconds = (value) => `${formatNumber(value, 2)} s`

/** What there is to say about a tempo and a bar of so many beats. */
export const describeTempo = (tempo, beats) => ({
  name: tempoName(tempo),
  beat: seconds(60 / tempo),
  bar: seconds((60 / tempo) * beats),
})
