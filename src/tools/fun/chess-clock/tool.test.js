import { describe, expect, it } from 'vitest'
import {
  checkFlag,
  clockText,
  endTurn,
  newClock,
  pauseClock,
  resumeClock,
  startClock,
  statusText,
  timeLeft,
} from './tool.js'

const T0 = 1_000_000
const blitz = () => startClock(newClock({ minutes: 3, increment: 2 }), 0, T0)
const both = (clock, now) => [timeLeft(clock, 0, now), timeLeft(clock, 1, now)]

describe('chess clock', () => {
  it('runs only the time of the player to move', () => {
    const fresh = newClock({ minutes: 3, increment: 2 })
    expect(both(fresh, T0 + 5000)).toEqual([180_000, 180_000])
    expect(statusText(fresh)).toBe('Press Start: Player 1 moves first.')

    const clock = blitz()
    expect(both(clock, T0 + 5000)).toEqual([175_000, 180_000])
    expect(statusText(clock)).toBe('Player 1 to move.')
  })

  it('passes the turn, adds the increment and counts the moves', () => {
    let clock = endTurn(blitz(), T0 + 5000)
    expect(clock.turn).toBe(1)
    expect(clock.moves).toEqual([1, 0])
    expect(both(clock, T0 + 5000)).toEqual([177_000, 180_000])
    expect(both(clock, T0 + 15_000)).toEqual([177_000, 170_000])
    expect(statusText(clock)).toBe('Player 2 to move.')

    clock = endTurn(clock, T0 + 15_000)
    expect(clock.turn).toBe(0)
    expect(clock.moves).toEqual([1, 1])
    expect(both(clock, T0 + 16_000)).toEqual([176_000, 172_000])
  })

  it('stops while it is paused, and goes on from there', () => {
    const paused = pauseClock(blitz(), T0 + 30_000)
    expect(paused.running).toBe(false)
    expect(both(paused, T0 + 500_000)).toEqual([150_000, 180_000])
    expect(statusText(paused)).toBe('Paused.')
    expect(pauseClock(paused, T0 + 600_000)).toBe(paused)
    // A move cannot be made on a clock that stands.
    expect(endTurn(paused, T0 + 600_000)).toBe(paused)

    const resumed = resumeClock(paused, T0 + 500_000)
    expect(both(resumed, T0 + 510_000)).toEqual([140_000, 180_000])
    expect(resumeClock(resumed, T0 + 520_000)).toBe(resumed)
    const fresh = newClock({ minutes: 1, increment: 0 })
    expect(resumeClock(fresh, T0)).toBe(fresh)
  })

  it('falls when the time is used up, and stays fallen', () => {
    const clock = blitz()
    expect(checkFlag(clock, T0 + 179_999)).toBe(clock)
    const fallen = checkFlag(clock, T0 + 180_000)
    expect(fallen).toMatchObject({ running: false, flagged: 0, left: [0, 180_000] })
    expect(statusText(fallen)).toBe('Player 1 ran out of time.')
    expect(checkFlag(fallen, T0 + 999_999)).toBe(fallen)
    expect(resumeClock(fallen, T0 + 999_999)).toBe(fallen)
    // Pressing the clock too late does not pass the turn.
    const late = endTurn(clock, T0 + 181_000)
    expect(late).toMatchObject({ flagged: 0, turn: 0, moves: [0, 0] })
    expect(both(late, T0 + 190_000)).toEqual([0, 180_000])
  })

  it('shows tenths of a second for the last ten seconds', () => {
    expect(clockText(180_000)).toBe('03:00')
    expect(clockText(179_001)).toBe('03:00')
    expect(clockText(5_400_000)).toBe('1:30:00')
    expect(clockText(10_001)).toBe('00:11')
    expect(clockText(10_000)).toBe('00:10')
    expect(clockText(9999)).toBe('00:09.9')
    expect(clockText(1050)).toBe('00:01.0')
    expect(clockText(0)).toBe('00:00.0')
  })
})
