import { describe, expect, it } from 'vitest'
import { clockDuration, readDuration, spellDuration } from './durations.js'

describe('readDuration', () => {
  it.each([
    ['1h 30m', 5400],
    ['90 minutes', 5400],
    ['1.5 hours', 5400],
    ['1:30', 5400],
    ['1:30:15', 5415],
    ['0:00:07.5', 7.5],
    ['100:00', 360_000],
    ['2 days, 4 hours and 5 min', 187_500],
    ['1w2d', 777_600],
    [' 45 S ', 45],
    ['250ms', 0.25],
    ['3 hrs 2 secs', 10_802],
  ])('reads %s', (text, seconds) => {
    expect(readDuration(text)).toBeCloseTo(seconds, 9)
  })

  it.each([
    ['90', 'is not a length of time: say which unit the number counts.'],
    ['1.5', 'say which unit'],
    ['2 months', 'is not a length of time: months and years have no fixed length.'],
    ['1 year 2 days', 'months and years have no fixed length'],
    ['soon', '“soon” is not a length of time. Write it as 1h 30m'],
    ['1h 30', 'is not a length of time.'],
    ['1h + 30m', 'is not a length of time.'],
    ['', 'is not a length of time.'],
    ['1:75', 'is not a length of time.'],
    ['5 parsecs', 'is not a length of time.'],
  ])('refuses %j', (text, message) => {
    expect(() => readDuration(text)).toThrow(message)
    expect(() => readDuration(text)).toThrow(expect.objectContaining({ name: 'ToolError' }))
  })
})

describe('writing durations', () => {
  it.each([
    [0, '0 seconds', '0:00:00'],
    [1, '1 second', '0:00:01'],
    [60, '1 minute', '0:01:00'],
    [8100, '2 hours 15 minutes', '2:15:00'],
    [90_061, '1 day 1 hour 1 minute 1 second', '25:01:01'],
    [604_800, '7 days', '168:00:00'],
    [0.3, '0.3 seconds', '0:00:00'],
    [61.25, '1 minute 1.25 seconds', '0:01:01'],
    [-5400, 'minus 1 hour 30 minutes', '-1:30:00'],
    [-0.2, 'minus 0.2 seconds', '0:00:00'],
  ])('%d seconds', (seconds, words, clock) => {
    expect(spellDuration(seconds)).toBe(words)
    expect(clockDuration(seconds)).toBe(clock)
  })

  it('keeps small sums exact', () => {
    expect(spellDuration(0.1 + 0.2)).toBe('0.3 seconds')
    expect(spellDuration(readDuration('100ms') + readDuration('200ms'))).toBe('0.3 seconds')
  })
})
