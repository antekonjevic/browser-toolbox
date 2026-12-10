// A metronome: when the beats fall, what a tempo is called, and the tempo of taps.

export const TEMPO_LEAST = 20
export const TEMPO_MOST = 300
export const TEMPO_START = 120
export const MOST_BEATS = 12

// The customary Italian names, each up to (not including) a tempo. Books differ
// by a few beats on where one ends and the next begins.
const NAMES = [
  [40, 'Grave'],
  [60, 'Largo'],
  [66, 'Larghetto'],
  [76, 'Adagio'],
  [108, 'Andante'],
  [120, 'Moderato'],
  [156, 'Allegro'],
  [176, 'Vivace'],
  [200, 'Presto'],
]

/** What musicians call a tempo in beats a minute. */
export const tempoName = (bpm) => NAMES.find(([below]) => bpm < below)?.[1] ?? 'Prestissimo'

/** A tempo kept within what the metronome plays, as a whole number. */
export const clampTempo = (bpm) => Math.min(TEMPO_MOST, Math.max(TEMPO_LEAST, Math.round(bpm)))

// Taps further apart than this (milliseconds) start a new count.
const TAP_FORGET = 2000
// The tempo follows the last taps, so that it can change while tapping.
const TAPS_KEPT = 8

/** The times of the taps so far, with one more at `now` (milliseconds). */
export function addTap(taps, now) {
  if (taps.length > 0 && now - taps.at(-1) > TAP_FORGET) return [now]
  return [...taps, now].slice(-TAPS_KEPT)
}

/** The tempo of taps, or null while there are fewer than two. */
export function tapTempo(taps) {
  if (taps.length < 2) return null
  return clampTempo(60000 / ((taps.at(-1) - taps[0]) / (taps.length - 1)))
}

/**
 * The beats that fall before `until`. `next` is { time, beat }: when the next
 * beat is due, in seconds on the clock of the sound system, and which beat of
 * the bar it is (0 is the first). Returns them as `due`, and the `next` after.
 */
export function dueBeats(next, until, bpm, beats) {
  const due = []
  let { time, beat } = next
  while (time < until) {
    // The bar may have become shorter since this beat was counted.
    beat %= beats
    due.push({ time, beat })
    time += 60 / bpm
    beat += 1
  }
  return { due, next: { time, beat: beat % beats } }
}

/** Which of the beats sent to the sound system is sounding at `now`, or null before the first. */
export function beatAt(sent, now) {
  return sent.findLast(({ time }) => time <= now) ?? null
}

// A click is a short tone that dies away quickly; the first beat of a bar is higher.
const CLICK_SECONDS = 0.05
const CLICK_FADE = 0.008
const CLICK_HERTZ = 1000
const ACCENT_HERTZ = 1500

/** The sound of one click, as samples between -1 and 1. */
export function clickSamples(sampleRate, accent) {
  const samples = new Float32Array(Math.round(CLICK_SECONDS * sampleRate))
  const hertz = accent ? ACCENT_HERTZ : CLICK_HERTZ
  for (let i = 0; i < samples.length; i++) {
    const t = i / sampleRate
    samples[i] = 0.9 * Math.sin(2 * Math.PI * hertz * t) * Math.exp(-t / CLICK_FADE)
  }
  return samples
}
