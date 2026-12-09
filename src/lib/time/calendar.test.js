import { describe, expect, it } from 'vitest'
import { MONTH_NAMES, monthWeeks, weekdayNames } from './calendar.js'

const _ = null

describe('monthWeeks', () => {
  it('lays a month out in weeks that start on Monday', () => {
    // 1 January 2026 is a Thursday.
    expect(monthWeeks(2026, 0, 1)).toEqual([
      [_, _, _, 1, 2, 3, 4],
      [5, 6, 7, 8, 9, 10, 11],
      [12, 13, 14, 15, 16, 17, 18],
      [19, 20, 21, 22, 23, 24, 25],
      [26, 27, 28, 29, 30, 31, _],
    ])
  })

  it('lays the same month out in weeks that start on Sunday', () => {
    expect(monthWeeks(2026, 0, 0)[0]).toEqual([_, _, _, _, 1, 2, 3])
    expect(monthWeeks(2026, 0, 0).at(-1)).toEqual([25, 26, 27, 28, 29, 30, 31])
  })

  it('needs four weeks for the shortest month and six for the longest', () => {
    // February 2026 starts on a Sunday; it fills four weeks that start on Sunday.
    expect(monthWeeks(2026, 1, 0)).toHaveLength(4)
    expect(monthWeeks(2026, 1, 1)).toHaveLength(5)
    expect(monthWeeks(2026, 1, 1)[0]).toEqual([_, _, _, _, _, _, 1])
    // March 2026 also starts on a Sunday: six weeks when a week starts on Monday.
    expect(monthWeeks(2026, 2, 1)).toHaveLength(6)
    expect(monthWeeks(2026, 2, 1).at(-1)).toEqual([30, 31, _, _, _, _, _])
  })

  it('knows the leap years', () => {
    const lastDay = (year) => monthWeeks(year, 1, 1).flat().filter(Boolean).at(-1)
    expect(lastDay(2028)).toBe(29)
    expect(lastDay(2026)).toBe(28)
    expect(lastDay(2000)).toBe(29)
    expect(lastDay(1900)).toBe(28)
  })

  it('holds every day of a year once', () => {
    for (const year of [1583, 2024, 2026, 9999]) {
      const days = MONTH_NAMES.flatMap((name, month) => monthWeeks(year, month, 1).flat())
      expect(days.filter(Boolean)).toHaveLength(year % 4 === 0 ? 366 : 365)
    }
    // December 1999 ends on a Friday, and January 2000 starts on the Saturday after it.
    expect(monthWeeks(1999, 11, 1).at(-1)).toEqual([27, 28, 29, 30, 31, _, _])
    expect(monthWeeks(2000, 0, 1)[0]).toEqual([_, _, _, _, _, 1, 2])
  })
})

describe('weekdayNames', () => {
  it('starts on the day a week starts on', () => {
    expect(weekdayNames(1).map((day) => day.short)).toEqual([
      'Mon',
      'Tue',
      'Wed',
      'Thu',
      'Fri',
      'Sat',
      'Sun',
    ])
    expect(weekdayNames(0)[0]).toEqual({ long: 'Sunday', short: 'Sun' })
    expect(weekdayNames(0)[6].long).toBe('Saturday')
  })
})
