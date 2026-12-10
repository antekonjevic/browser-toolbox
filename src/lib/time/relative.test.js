import { describe, expect, it } from 'vitest'
import { readRelative, relativeTime, shiftMoment } from './relative.js'

const NOW = Date.UTC(2026, 11, 8, 12, 0, 0)
const at = (iso) => Date.parse(iso) / 1000

describe('relativeTime', () => {
  it.each([
    ['2026-12-08T12:00:00Z', 'now'],
    ['2026-12-08T12:00:30Z', 'in 30 seconds'],
    ['2026-12-08T11:55:00Z', '5 minutes ago'],
    ['2026-12-08T15:00:00Z', 'in 3 hours'],
    ['2026-12-09T12:00:00Z', 'tomorrow'],
    ['2026-12-22T12:00:00Z', 'in 2 weeks'],
    ['2026-09-08T12:00:00Z', '3 months ago'],
    ['2036-01-01T00:00:00Z', 'in 9 years'],
  ])('%s is %s', (iso, words) => {
    expect(relativeTime(at(iso), NOW)).toBe(words)
  })
})

describe('readRelative', () => {
  it.each([
    ['now', []],
    ['Today', []],
    ['tomorrow', [[1, 'day']]],
    ['Yesterday.', [[-1, 'day']]],
    ['3 days ago', [[-3, 'day']]],
    ['in 3 days', [[3, 'day']]],
    ['2 hours from now', [[2, 'hour']]],
    ['an hour ago', [[-1, 'hour']]],
    ['a week later', [[1, 'week']]],
    ['two months ago', [[-2, 'month']]],
    [
      'in 1 week and 2 days',
      [
        [1, 'week'],
        [2, 'day'],
      ],
    ],
    [
      '1 day, 2 hours and 30 min ago',
      [
        [-1, 'day'],
        [-2, 'hour'],
        [-30, 'minute'],
      ],
    ],
    ['+90s', [[90, 'second']]],
    ['- 2 yrs', [[-2, 'year']]],
    ['in 1.5 hours', [[1.5, 'hour']]],
    [
      'in 1h30m',
      [
        [1, 'hour'],
        [30, 'minute'],
      ],
    ],
    ['next month', [[1, 'month']]],
    ['last year', [[-1, 'year']]],
    ['this week', [[0, 'week']]],
    ['10 minutes earlier', [[-10, 'minute']]],
    ['zero days ago', [[-0, 'day']]],
  ])('reads %s', (text, steps) => {
    expect(readRelative(text)).toEqual(steps)
  })

  it.each([
    '',
    '3 days',
    'soon',
    'in a while',
    'in 3 parsecs',
    'next tuesday',
    'in 3 days ago',
    'in 1.5 months',
    '0.5 years ago',
    'in days',
    'in 3',
    '+',
    'in 3 days !?',
    'in',
    '2026-01-31',
  ])('gives null for %j', (text) => {
    expect(readRelative(text)).toBeNull()
  })
})

describe('shiftMoment', () => {
  const from = Date.parse('2026-01-31T14:30:00Z')
  const iso = (ms) => new Date(ms).toISOString()

  it('moves by fixed lengths', () => {
    expect(iso(shiftMoment(from, [[-3, 'day']]))).toBe('2026-01-28T14:30:00.000Z')
    expect(
      iso(
        shiftMoment(from, [
          [1, 'week'],
          [2, 'day'],
        ]),
      ),
    ).toBe('2026-02-09T14:30:00.000Z')
    expect(
      iso(
        shiftMoment(from, [
          [1.5, 'hour'],
          [-30, 'second'],
        ]),
      ),
    ).toBe('2026-01-31T15:59:30.000Z')
    expect(shiftMoment(from, [])).toBe(from)
  })

  it('moves by months and years on the calendar', () => {
    expect(iso(shiftMoment(from, [[1, 'month']]))).toBe('2026-02-28T14:30:00.000Z')
    expect(iso(shiftMoment(from, [[-2, 'month']]))).toBe('2025-11-30T14:30:00.000Z')
    expect(iso(shiftMoment(from, [[1, 'year']]))).toBe('2027-01-31T14:30:00.000Z')
    expect(iso(shiftMoment(Date.parse('2024-02-29T00:00:00Z'), [[-1, 'year']]))).toBe(
      '2023-02-28T00:00:00.000Z',
    )
    expect(
      iso(
        shiftMoment(from, [
          [1, 'month'],
          [1, 'day'],
        ]),
      ),
    ).toBe('2026-03-01T14:30:00.000Z')
  })
})
