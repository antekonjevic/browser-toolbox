// The ISO 8601 week of a date.
import { WEEKDAY_NAMES, isoWeek, isoWeeksInYear, longDay, readDay } from '#lib/time/dates.js'

export const inputs = [{ id: 'date', type: 'date', label: 'Date (empty: today)', default: '' }]

export const outputs = [
  { id: 'week', label: 'Week number' },
  { id: 'written', label: 'Written as (ISO 8601)' },
  { id: 'weekday', label: 'Day of the week' },
  { id: 'start', label: 'The week starts on' },
  { id: 'end', label: 'The week ends on' },
  { id: 'weeks', label: 'Weeks in that year' },
]

export function calculate({ date }) {
  const { year, week, weekday, monday } = isoWeek(readDay(date))
  const written = `${String(year).padStart(4, '0')}-W${String(week).padStart(2, '0')}`
  return {
    week,
    written: `${written} (this day: ${written}-${weekday})`,
    weekday: `${WEEKDAY_NAMES[weekday % 7]}, day ${weekday} of 7`,
    start: longDay(monday),
    end: longDay(monday + 6),
    weeks: isoWeeksInYear(year),
  }
}

export const examples = [
  {
    values: { date: '2026-01-31' },
    results: {
      week: 5,
      written: '2026-W05 (this day: 2026-W05-6)',
      weekday: 'Saturday, day 6 of 7',
      start: 'Monday, 26 January 2026',
      end: 'Sunday, 1 February 2026',
      weeks: 53,
    },
  },
  {
    // The first days of January can belong to the last week of the year before.
    values: { date: '2027-01-01' },
    results: {
      week: 53,
      written: '2026-W53 (this day: 2026-W53-5)',
      weekday: 'Friday, day 5 of 7',
      start: 'Monday, 28 December 2026',
      end: 'Sunday, 3 January 2027',
      weeks: 53,
    },
  },
  {
    values: { date: '2024-12-30' },
    results: {
      week: 1,
      written: '2025-W01 (this day: 2025-W01-1)',
      weekday: 'Monday, day 1 of 7',
      start: 'Monday, 30 December 2024',
      end: 'Sunday, 5 January 2025',
      weeks: 52,
    },
  },
  {
    values: { date: '2026-02-01' },
    results: {
      week: 5,
      written: '2026-W05 (this day: 2026-W05-7)',
      weekday: 'Sunday, day 7 of 7',
      start: 'Monday, 26 January 2026',
      end: 'Sunday, 1 February 2026',
      weeks: 53,
    },
  },
]

export const invalid = [{ values: { date: '2026-02-29' } }, { values: { date: 'week 5' } }]
