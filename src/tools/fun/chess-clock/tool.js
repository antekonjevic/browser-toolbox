// A game clock for two: each player has a time that runs only on their turn.
import { timerText } from '#lib/time/timer.js'

export const FIELDS = [
  {
    id: 'minutes',
    type: 'number',
    label: 'Minutes for each player',
    default: 5,
    min: 0.5,
    max: 180,
  },
  {
    id: 'increment',
    type: 'number',
    label: 'Seconds added after each move',
    default: 0,
    min: 0,
    max: 60,
    integer: true,
  },
]

export const NAMES = ['Player 1', 'Player 2']

/**
 * A clock before the first move. `left` is each player's time in
 * milliseconds as it was when the turn began; `turn` is whose time runs.
 */
export const newClock = ({ minutes, increment }) => ({
  left: [minutes * 60_000, minutes * 60_000],
  increment: increment * 1000,
  turn: null,
  since: null,
  running: false,
  moves: [0, 0],
  flagged: null,
})

/** A player's time at this moment. */
export const timeLeft = (clock, side, now) =>
  Math.max(0, clock.left[side] - (clock.running && clock.turn === side ? now - clock.since : 0))

/** Starts the clock of the player who moves first. */
export const startClock = (clock, side, now) => ({
  ...clock,
  turn: side,
  since: now,
  running: true,
})

/** Stops the clock for good when the player to move has no time left. */
export function checkFlag(clock, now) {
  if (!clock.running || timeLeft(clock, clock.turn, now) > 0) return clock
  return {
    ...clock,
    left: clock.left.with(clock.turn, 0),
    since: null,
    running: false,
    flagged: clock.turn,
  }
}

/** The player to move has moved: their increment is added and the other clock runs. */
export function endTurn(clock, now) {
  const checked = checkFlag(clock, now)
  if (!checked.running) return checked
  const side = clock.turn
  return {
    ...clock,
    left: clock.left.with(side, timeLeft(clock, side, now) + clock.increment),
    moves: clock.moves.with(side, clock.moves[side] + 1),
    turn: 1 - side,
    since: now,
  }
}

export const pauseClock = (clock, now) =>
  clock.running
    ? {
        ...clock,
        left: clock.left.with(clock.turn, timeLeft(clock, clock.turn, now)),
        since: null,
        running: false,
      }
    : clock

export const resumeClock = (clock, now) =>
  clock.running || clock.turn === null || clock.flagged !== null
    ? clock
    : { ...clock, since: now, running: true }

/** A time as the clock shows it: tenths of a second for the last ten seconds. */
export const clockText = (ms) =>
  ms >= 10_000 ? timerText(ms, { up: true }) : `${timerText(ms)}.${Math.floor((ms % 1000) / 100)}`

/** What is going on, in words. */
export function statusText(clock) {
  if (clock.turn === null) return `Press Start: ${NAMES[0]} moves first.`
  if (clock.flagged !== null) return `${NAMES[clock.flagged]} ran out of time.`
  return clock.running ? `${NAMES[clock.turn]} to move.` : 'Paused.'
}
