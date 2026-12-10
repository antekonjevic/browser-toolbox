import { describe, expect, it } from 'vitest'
import {
  DEFAULT_LENGTH,
  MODE_FIELD,
  SOUND_FIELD,
  pauseCount,
  readGoal,
  resumeCount,
  settle,
  startCount,
  statusText,
  timeLeft,
} from './tool.js'

const NOW = Date.parse('2026-01-31T13:30:00Z')
const length = (text) => readGoal({ mode: 'length', length: text, until: '' }, NOW)
const until = (text) => readGoal({ mode: 'until', length: '', until: text }, NOW)

describe('what a countdown counts', () => {
  it.each([
    [DEFAULT_LENGTH, 300_000],
    ['25m', 1_500_000],
    ['1h 30m', 5_400_000],
    ['1:30:00', 5_400_000],
    ['90s', 90_000],
    [' 10 ', 600_000],
    ['0.5', 30_000],
    ['1.5 seconds', 1500],
    ['2 days', 172_800_000],
  ])('reads the length %s as %i ms', (text, ms) => {
    expect(length(text)).toBe(ms)
  })

  it.each([
    ['', 'Type how long'],
    ['   ', 'Type how long'],
    ['0', 'longer than zero'],
    ['0 minutes', 'longer than zero'],
    ['a while', 'not a length of time'],
  ])('refuses the length “%s”', (text, message) => {
    expect(() => length(text)).toThrow(expect.objectContaining({ name: 'ToolError' }))
    expect(() => length(text)).toThrow(message)
  })

  it('counts to a date and time on this computer’s clock', () => {
    expect(until('2026-01-31T13:35')).toBe(300_000)
    expect(until('2026-02-01T13:30:10')).toBe(86_410_000)
    expect(() => until('')).toThrow('Choose the date and the time')
    expect(() => until('2026-01-31')).toThrow('Choose the date and the time')
    expect(() => until('2026-01-31T13:30')).toThrow('have passed')
    expect(() => until('2025-12-31T23:59')).toThrow('have passed')
  })

  it('offers both ways to count, and a beep', () => {
    expect(MODE_FIELD.data.map((item) => item.value)).toEqual(['length', 'until'])
    expect(SOUND_FIELD.default).toBe(true)
  })
})

describe('a countdown', () => {
  it('runs down to nothing, and not past it', () => {
    const count = startCount(5000, NOW)
    expect(timeLeft(count, NOW)).toBe(5000)
    expect(timeLeft(count, NOW + 1200)).toBe(3800)
    expect(timeLeft(count, NOW + 9000)).toBe(0)
  })

  it('stands still while it is paused', () => {
    const paused = pauseCount(startCount(5000, NOW), NOW + 2000)
    expect(timeLeft(paused, NOW + 60_000)).toBe(3000)
    const again = resumeCount(paused, NOW + 60_000)
    expect(timeLeft(again, NOW + 61_000)).toBe(2000)
  })

  it('is done once nothing is left, and stays done', () => {
    const count = startCount(5000, NOW)
    expect(settle(count, NOW + 4999)).toBe(count)
    const done = settle(count, NOW + 5200)
    expect(done).toMatchObject({ done: true, timer: { running: false } })
    expect(settle(done, NOW + 9000)).toBe(done)
    expect(timeLeft(done, NOW + 9000)).toBe(0)
  })

  it('says what it is doing', () => {
    const count = startCount(300_000, NOW)
    expect(statusText(count, NOW)).toBe('Ends Sat 31 Jan 2026, 13:35')
    expect(statusText(count, NOW + 60_000)).toBe('Ends Sat 31 Jan 2026, 13:35')
    expect(statusText(pauseCount(count, NOW + 1000), NOW + 5000)).toBe('Paused')
    expect(statusText(settle(count, NOW + 300_000), NOW + 300_000)).toBe('Time is up')
  })
})
