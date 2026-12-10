// The time between two dates.
import {
  WEEKEND_FIELD,
  calendarDiff,
  readDay,
  spellCalendarDiff,
  workingDaysBetween,
} from '#lib/time/dates.js'

export const inputs = [
  { id: 'from', type: 'date', label: 'Start date (empty: today)', default: '' },
  { id: 'to', type: 'date', label: 'End date (empty: today)', default: '' },
  { id: 'inclusive', type: 'switch', label: 'Count the end date too', default: false },
  WEEKEND_FIELD,
]

export const outputs = [
  { id: 'days', label: 'Days' },
  { id: 'breakdown', label: 'Years, months and days' },
  { id: 'weeks', label: 'Weeks' },
  { id: 'working', label: 'Working days' },
]

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`

export function calculate({ from, to, inclusive, weekend }) {
  const start = readDay(from, 'The start date')
  const end = readDay(to, 'The end date')
  // Counted from the earlier date to the later one; the sign says which way.
  const first = Math.min(start, end)
  const last = Math.max(start, end) + (inclusive ? 1 : 0)
  const days = last - first
  const backwards = end < start
  const rest = days % 7
  return {
    days: backwards ? -days : days,
    breakdown: spellCalendarDiff(calendarDiff(first, last)) + (backwards ? ', counted back' : ''),
    weeks: plural(Math.floor(days / 7), 'week') + (rest > 0 ? ` and ${plural(rest, 'day')}` : ''),
    working: workingDaysBetween(first, last, weekend),
  }
}

export const examples = [
  {
    values: { from: '2026-01-31', to: '2026-12-25' },
    results: {
      days: 328,
      breakdown: '10 months and 25 days',
      weeks: '46 weeks and 6 days',
      working: 234,
    },
  },
  {
    values: { from: '2026-01-01', to: '2026-12-31', inclusive: true },
    results: { days: 365, breakdown: '1 year', weeks: '52 weeks and 1 day', working: 261 },
  },
  {
    values: { from: '2026-03-01', to: '2026-01-31' },
    results: {
      days: -29,
      breakdown: '1 month and 1 day, counted back',
      weeks: '4 weeks and 1 day',
      working: 20,
    },
  },
  {
    values: { from: '2024-02-29', to: '2024-02-29' },
    results: { days: 0, breakdown: '0 days', weeks: '0 weeks', working: 0 },
  },
  {
    values: { from: '2026-02-02', to: '2026-02-09', weekend: '' },
    results: { days: 7, breakdown: '7 days', weeks: '1 week', working: 7 },
  },
]

export const invalid = [
  { values: { from: '2026-02-30', to: '2026-03-01' } },
  { values: { from: '2026-01-01', to: 'tomorrow' } },
]
