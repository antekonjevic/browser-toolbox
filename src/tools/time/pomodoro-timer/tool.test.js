import { describe, expect, it } from 'vitest'
import { defaultValues } from '#toolkit/fields.js'
import {
  FIRST,
  SETTINGS,
  pauseSession,
  phaseText,
  settle,
  skip,
  startSession,
  timeLeft,
} from './tool.js'

const MIN = 60_000
const settings = defaultValues(SETTINGS)
/** Lets every phase of a running session run out, `count` times. */
function run(session, count, now, lengths = settings) {
  let current = session
  let at = now
  for (let i = 0; i < count; i++) {
    at += timeLeft(current, lengths, at)
    current = settle(current, lengths, at)
  }
  return { session: current, at }
}

describe('pomodoro', () => {
  it('starts with 25 minutes of focus, 5 and 15 of break, and a long break after 4', () => {
    expect(settings).toEqual({ focus: 25, short: 5, long: 15, every: 4, auto: true, sound: true })
    expect(timeLeft(FIRST, settings, 0)).toBe(25 * MIN)
    expect(phaseText(FIRST)).toBe('Focus, round 1')
  })

  it('counts a phase down while it runs, and waits while it is paused', () => {
    const running = startSession(FIRST, 1000)
    expect(timeLeft(running, settings, 1000 + 10 * MIN)).toBe(15 * MIN)
    expect(settle(running, settings, 1000 + 10 * MIN)).toBe(running)
    const paused = pauseSession(running, 1000 + 10 * MIN)
    expect(timeLeft(paused, settings, 1000 + 500 * MIN)).toBe(15 * MIN)
    expect(settle(paused, settings, 1000 + 500 * MIN)).toBe(paused)
    expect(settle(FIRST, settings, 99 * MIN)).toBe(FIRST)
  })

  it('goes from focus to a break and back, with a long break after the fourth round', () => {
    const phases = []
    let state = { session: startSession(FIRST, 0), at: 0 }
    for (let i = 0; i < 9; i++) {
      state = run(state.session, 1, state.at)
      phases.push(`${phaseText(state.session)} at ${state.at / MIN}`)
    }
    expect(phases).toEqual([
      'Short break after round 1 at 25',
      'Focus, round 2 at 30',
      'Short break after round 2 at 55',
      'Focus, round 3 at 60',
      'Short break after round 3 at 85',
      'Focus, round 4 at 90',
      'Long break after round 4 at 115',
      'Focus, round 5 at 130',
      'Short break after round 5 at 155',
    ])
    expect(state.session).toMatchObject({ finished: 5, timer: { running: true, since: 155 * MIN } })
  })

  it('waits for a click between phases when asked to', () => {
    const manual = { ...settings, auto: false }
    const next = settle(startSession(FIRST, 0), manual, 25 * MIN)
    expect(next).toEqual({
      phase: 'short',
      round: 1,
      finished: 1,
      timer: { running: false, since: null, banked: 0 },
    })
    expect(timeLeft(next, manual, 99 * MIN)).toBe(5 * MIN)
  })

  it('follows other lengths, and a long break after every round', () => {
    const own = { ...settings, focus: 50, short: 10, long: 30, every: 1 }
    const { session, at } = run(startSession(FIRST, 0), 1, 0, own)
    expect(phaseText(session)).toBe('Long break after round 1')
    expect(at).toBe(50 * MIN)
    expect(timeLeft(session, own, at)).toBe(30 * MIN)
  })

  it('skips a phase without counting it as finished', () => {
    const running = startSession(FIRST, 0)
    const skipped = skip(running, settings, 3 * MIN)
    expect(skipped).toEqual({
      phase: 'short',
      round: 1,
      finished: 0,
      timer: { running: true, since: 3 * MIN, banked: 0 },
    })
    expect(skip(skipped, settings, 4 * MIN)).toMatchObject({ phase: 'focus', round: 2 })
    expect(skip(FIRST, settings, 0).timer.running).toBe(false)
  })
})
