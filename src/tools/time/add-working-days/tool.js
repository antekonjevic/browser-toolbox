// The date a number of working days from a date.
import { WEEKEND_FIELD, addWorkingDays, longDay, readDay, writeDay } from '#lib/time/dates.js'

export const inputs = [
  { id: 'start', type: 'date', label: 'Start date (empty: today)', default: '' },
  {
    id: 'days',
    type: 'number',
    label: 'Working days to add (negative: before)',
    default: 10,
    integer: true,
    min: -100000,
    max: 100000,
  },
  WEEKEND_FIELD,
]

export const outputs = [
  { id: 'date', label: 'Date' },
  { id: 'day', label: 'Which is' },
  { id: 'calendar', label: 'Calendar days from the start' },
]

export function calculate({ start, days, weekend }) {
  const from = readDay(start, 'The start date')
  const day = addWorkingDays(from, days, weekend)
  return { date: writeDay(day), day: longDay(day), calendar: day - from }
}

export const examples = [
  {
    values: { start: '2026-01-30', days: 10 },
    results: { date: '2026-02-13', day: 'Friday, 13 February 2026', calendar: 14 },
  },
  {
    values: { start: '2026-01-31', days: 1 },
    results: { date: '2026-02-02', day: 'Monday, 2 February 2026', calendar: 2 },
  },
  {
    values: { start: '2026-02-02', days: -1 },
    results: { date: '2026-01-30', day: 'Friday, 30 January 2026', calendar: -3 },
  },
  {
    values: { start: '2026-01-29', days: 3, weekend: '56' },
    results: { date: '2026-02-03', day: 'Tuesday, 3 February 2026', calendar: 5 },
  },
  {
    values: { start: '2026-01-31', days: 0 },
    results: { date: '2026-01-31', day: 'Saturday, 31 January 2026', calendar: 0 },
  },
  {
    values: { start: '2026-01-31', days: 30, weekend: '' },
    results: { date: '2026-03-02', day: 'Monday, 2 March 2026', calendar: 30 },
  },
]

export const invalid = [{ values: { start: '2026-13-01' } }, { values: { start: 'Monday' } }]
