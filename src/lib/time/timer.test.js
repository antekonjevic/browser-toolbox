import { describe, expect, it } from 'vitest'
import { STOPPED, elapsedMs, pauseTimer, startTimer, timerText } from './timer.js'

describe('a timer', () => {
  it('counts from the moment it was started, whenever it is asked', () => {
    const running = startTimer(STOPPED, 1000)
    expect(running).toEqual({ running: true, since: 1000, banked: 0 })
    expect(elapsedMs(STOPPED, 5000)).toBe(0)
    expect(elapsedMs(running, 1000)).toBe(0)
    expect(elapsedMs(running, 3500)).toBe(2500)
    // A clock that was set back does not give a negative time.
    expect(elapsedMs(running, 500)).toBe(0)
  })

  it('keeps what it counted through a pause', () => {
    const paused = pauseTimer(startTimer(STOPPED, 1000), 3500)
    expect(paused).toEqual({ running: false, since: null, banked: 2500 })
    expect(elapsedMs(paused, 99_000)).toBe(2500)
    const again = startTimer(paused, 10_000)
    expect(elapsedMs(again, 10_500)).toBe(3000)
  })

  it('ignores a second start and a second pause', () => {
    const running = startTimer(STOPPED, 1000)
    expect(startTimer(running, 2000)).toBe(running)
    const paused = pauseTimer(running, 2000)
    expect(pauseTimer(paused, 3000)).toBe(paused)
  })
})

describe('timerText', () => {
  it.each([
    [0, '00:00'],
    [999, '00:00'],
    [1000, '00:01'],
    [61_000, '01:01'],
    [3_599_999, '59:59'],
    [3_600_000, '1:00:00'],
    [36_610_000, '10:10:10'],
    [86_400_000, '1d 00:00:00'],
    [2 * 86_400_000 + 3_723_000, '2d 01:02:03'],
    [-5000, '00:00'],
  ])('writes %i ms as %s', (ms, text) => {
    expect(timerText(ms)).toBe(text)
  })

  it('counts a started second as a whole one for a countdown', () => {
    expect(timerText(1, { up: true })).toBe('00:01')
    expect(timerText(59_001, { up: true })).toBe('01:00')
    expect(timerText(60_000, { up: true })).toBe('01:00')
    expect(timerText(0, { up: true })).toBe('00:00')
  })

  it('adds hundredths of a second for a stopwatch', () => {
    expect(timerText(0, { hundredths: true })).toBe('00:00.00')
    expect(timerText(62_345, { hundredths: true })).toBe('01:02.34')
    expect(timerText(3_600_009, { hundredths: true })).toBe('1:00:00.00')
  })
})
