import { describe, expect, it } from 'vitest'
import {
  WEEKEND_FIELD,
  addMonths,
  addWorkingDays,
  calendarDiff,
  dayOfYear,
  dayParts,
  isLeapYear,
  isoWeek,
  isoWeeksInYear,
  localToday,
  longDay,
  readDay,
  spellCalendarDiff,
  toDay,
  workingDaysBetween,
  writeDay,
} from './dates.js'

const day = (text) => readDay(text)

describe('day counts', () => {
  it('counts days from 1970-01-01, also for early years', () => {
    expect(toDay(1970, 1, 1)).toBe(0)
    expect(toDay(1970, 1, 2)).toBe(1)
    expect(toDay(1969, 12, 31)).toBe(-1)
    expect(writeDay(toDay(50, 3, 1))).toBe('0050-03-01')
    expect(dayParts(toDay(2026, 1, 31))).toEqual({ year: 2026, month: 1, date: 31, weekday: 6 })
    expect(writeDay(toDay(2026, 2, 0))).toBe('2026-01-31')
  })

  it('reads and writes dates', () => {
    expect(writeDay(day('2026-01-31'))).toBe('2026-01-31')
    expect(writeDay(day(' 2024-2-9 '))).toBe('2024-02-09')
    expect(longDay(day('2026-01-31'))).toBe('Saturday, 31 January 2026')
    expect(longDay(day('2024-02-29'))).toBe('Thursday, 29 February 2024')
  })

  it('reads an empty date as today, in local time', () => {
    const now = new Date(2026, 0, 31, 23, 59)
    expect(writeDay(readDay('', 'The date', now))).toBe('2026-01-31')
    expect(writeDay(localToday(now))).toBe('2026-01-31')
    expect(writeDay(readDay('  '))).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(writeDay(localToday())).toBe(writeDay(readDay('')))
  })

  it.each(['31.01.2026', '2026-02-30', '2026-13-01', '2026-00-10', '2026-01-00', '26-01-31', 'x'])(
    'refuses %s',
    (text) => {
      expect(() => readDay(text, 'The start')).toThrow(
        'The start is not a date. Write it as year-month-day, such as 2026-01-31.',
      )
      expect(() => readDay(text)).toThrow(expect.objectContaining({ name: 'ToolError' }))
    },
  )

  it('knows leap years and the day of the year', () => {
    expect([1900, 2000, 2024, 2026].map(isLeapYear)).toEqual([false, true, true, false])
    expect(dayOfYear(day('2026-01-01'))).toEqual({ year: 2026, number: 1, length: 365 })
    expect(dayOfYear(day('2026-12-31'))).toEqual({ year: 2026, number: 365, length: 365 })
    expect(dayOfYear(day('2024-12-31'))).toEqual({ year: 2024, number: 366, length: 366 })
    expect(dayOfYear(day('2024-03-01')).number).toBe(61)
  })
})

describe('isoWeek', () => {
  it.each([
    ['2026-01-01', 2026, 1, 4],
    ['2026-01-31', 2026, 5, 6],
    ['2026-12-31', 2026, 53, 4],
    ['2027-01-01', 2026, 53, 5],
    ['2027-01-04', 2027, 1, 1],
    ['2024-12-30', 2025, 1, 1],
    ['2021-01-03', 2020, 53, 7],
    ['2023-01-01', 2022, 52, 7],
  ])('%s is in week %i-W%i, weekday %i', (text, year, week, weekday) => {
    expect(isoWeek(day(text))).toMatchObject({ year, week, weekday })
  })

  it('gives the Monday of the week, and the weeks of a year', () => {
    expect(writeDay(isoWeek(day('2026-01-01')).monday)).toBe('2025-12-29')
    expect(writeDay(isoWeek(day('2026-02-01')).monday)).toBe('2026-01-26')
    expect([2020, 2021, 2024, 2026, 2032].map(isoWeeksInYear)).toEqual([53, 52, 52, 53, 53])
  })
})

describe('calendar differences', () => {
  it('adds months, staying inside the month', () => {
    expect(writeDay(addMonths(day('2026-01-31'), 1))).toBe('2026-02-28')
    expect(writeDay(addMonths(day('2024-01-31'), 1))).toBe('2024-02-29')
    expect(writeDay(addMonths(day('2026-01-15'), 12))).toBe('2027-01-15')
    expect(writeDay(addMonths(day('2026-03-31'), -1))).toBe('2026-02-28')
    expect(writeDay(addMonths(day('2026-01-15'), -2))).toBe('2025-11-15')
  })

  it.each([
    ['2026-01-01', '2026-01-01', 0, 0, 0, '0 days'],
    ['2026-01-01', '2026-01-02', 0, 0, 1, '1 day'],
    ['2026-01-31', '2026-03-01', 0, 1, 1, '1 month and 1 day'],
    ['2026-01-31', '2026-02-28', 0, 1, 0, '1 month'],
    // A day of the month that does not exist is counted as the last one there is.
    ['2000-02-29', '2026-02-28', 26, 0, 0, '26 years'],
    ['2000-02-29', '2026-02-27', 25, 11, 29, '25 years, 11 months and 29 days'],
    ['2000-02-29', '2026-03-01', 26, 0, 1, '26 years and 1 day'],
    ['2024-03-15', '2026-05-18', 2, 2, 3, '2 years, 2 months and 3 days'],
    ['2025-12-31', '2026-01-01', 0, 0, 1, '1 day'],
    ['2020-01-01', '2026-01-01', 6, 0, 0, '6 years'],
  ])('%s to %s', (from, to, years, months, days, text) => {
    const diff = calendarDiff(day(from), day(to))
    expect(diff).toEqual({ years, months, days })
    expect(spellCalendarDiff(diff)).toBe(text)
  })
})

describe('working days', () => {
  it('counts them from the first day up to the last, which is left out', () => {
    expect(workingDaysBetween(day('2026-01-05'), day('2026-01-09'))).toBe(4)
    expect(workingDaysBetween(day('2026-01-05'), day('2026-01-12'))).toBe(5)
    expect(workingDaysBetween(day('2026-01-10'), day('2026-01-12'))).toBe(0)
    expect(workingDaysBetween(day('2026-01-09'), day('2026-01-12'))).toBe(1)
    expect(workingDaysBetween(day('2026-01-01'), day('2027-01-01'))).toBe(261)
    expect(workingDaysBetween(day('2026-01-05'), day('2026-01-05'))).toBe(0)
  })

  it('goes by the days off that are chosen', () => {
    const [from, to] = [day('2026-01-01'), day('2026-01-15')]
    expect(workingDaysBetween(from, to, '56')).toBe(10)
    expect(workingDaysBetween(from, to, '0')).toBe(12)
    expect(workingDaysBetween(from, to, '')).toBe(14)
    for (const { value } of WEEKEND_FIELD.data) expect(value).toMatch(/^[0-6]*$/)
  })

  it.each([
    ['2026-01-05', 0, '2026-01-05'],
    ['2026-01-05', 1, '2026-01-06'],
    ['2026-01-05', 5, '2026-01-12'],
    ['2026-01-09', 1, '2026-01-12'],
    ['2026-01-10', 1, '2026-01-12'],
    ['2026-01-10', 0, '2026-01-10'],
    ['2026-01-12', -1, '2026-01-09'],
    ['2026-01-11', -1, '2026-01-09'],
    ['2026-01-05', 260, '2027-01-04'],
    ['2026-01-05', -10, '2025-12-22'],
  ])('%s plus %i working days is %s', (start, count, end) => {
    expect(writeDay(addWorkingDays(day(start), count))).toBe(end)
  })

  it.each([
    // A Saturday and a Sunday, by whole weeks and by more: never onto a weekend.
    ['2026-01-31', 5, '2026-02-06'],
    ['2026-02-01', 5, '2026-02-06'],
    ['2026-02-01', 10, '2026-02-13'],
    ['2026-02-01', 6, '2026-02-09'],
    ['2026-01-31', -5, '2026-01-26'],
    ['2026-02-01', -5, '2026-01-26'],
    ['2026-02-01', -6, '2026-01-23'],
    ['2030-02-24', 355, '2031-07-04'],
    ['2026-02-01', 0, '2026-02-01'],
  ])('counts from a day off: %s and %i working days is %s', (start, count, end) => {
    expect(writeDay(addWorkingDays(day(start), count))).toBe(end)
  })

  it('adds working days with other days off', () => {
    expect(writeDay(addWorkingDays(day('2026-01-08'), 1, '56'))).toBe('2026-01-11')
    expect(writeDay(addWorkingDays(day('2026-01-10'), 1, '0'))).toBe('2026-01-12')
    expect(writeDay(addWorkingDays(day('2026-01-10'), 10, ''))).toBe('2026-01-20')
  })
})
