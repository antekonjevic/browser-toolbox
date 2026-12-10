// The Pomodoro technique: rounds of focused work with breaks between them.
import { STOPPED, elapsedMs, pauseTimer, startTimer } from '#lib/time/timer.js'

export const SETTINGS = [
  { id: 'focus', type: 'number', label: 'Focus', default: 25, min: 1, max: 180, suffix: ' min' },
  {
    id: 'short',
    type: 'number',
    label: 'Short break',
    default: 5,
    min: 1,
    max: 60,
    suffix: ' min',
  },
  {
    id: 'long',
    type: 'number',
    label: 'Long break',
    default: 15,
    min: 1,
    max: 120,
    suffix: ' min',
  },
  {
    id: 'every',
    type: 'number',
    label: 'Long break after',
    default: 4,
    integer: true,
    min: 1,
    max: 12,
    suffix: ' rounds',
  },
  { id: 'auto', type: 'switch', label: 'Start the next one by itself', default: true },
  { id: 'sound', type: 'switch', label: 'Beep at each change', default: true },
]

const NAMES = { focus: 'Focus', short: 'Short break', long: 'Long break' }

/** A session before it starts: the first round of focus, with none finished. */
export const FIRST = { phase: 'focus', round: 1, finished: 0, timer: STOPPED }

export const timeLeft = (session, settings, now) =>
  Math.max(0, settings[session.phase] * 60_000 - elapsedMs(session.timer, now))

/** What follows: a break after focus (a long one after every few rounds), then the next round. */
function following({ phase, round }, every) {
  if (phase !== 'focus') return { phase: 'focus', round: round + 1 }
  return { phase: round % every === 0 ? 'long' : 'short', round }
}

/**
 * The session as it is at a tick: once a phase has run out, the next one,
 * running by itself or waiting for a click. A session that is not over is
 * returned as it was.
 */
export function settle(session, settings, now) {
  if (!session.timer.running || timeLeft(session, settings, now) > 0) return session
  return {
    ...following(session, settings.every),
    finished: session.finished + (session.phase === 'focus' ? 1 : 0),
    timer: settings.auto ? startTimer(STOPPED, now) : STOPPED,
  }
}

/** Leaves the phase early. A focus round that is skipped does not count as finished. */
export const skip = (session, settings, now) => ({
  ...following(session, settings.every),
  finished: session.finished,
  timer: session.timer.running ? startTimer(STOPPED, now) : STOPPED,
})

export const startSession = (session, now) => ({
  ...session,
  timer: startTimer(session.timer, now),
})

export const pauseSession = (session, now) => ({
  ...session,
  timer: pauseTimer(session.timer, now),
})

/** "Focus, round 2" or "Short break after round 2". */
export const phaseText = ({ phase, round }) =>
  phase === 'focus' ? `Focus, round ${round}` : `${NAMES[phase]} after round ${round}`
