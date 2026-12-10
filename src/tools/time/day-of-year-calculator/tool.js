// Which day of its year a date is.
import { dayOfYear, readDay } from '#lib/time/dates.js'

export const inputs = [{ id: 'date', type: 'date', label: 'Date (empty: today)', default: '' }]

export const outputs = [
  { id: 'number', label: 'Day of the year' },
  { id: 'left', label: 'Days left in the year' },
  { id: 'length', label: 'The year has' },
  { id: 'passed', label: 'Of the year has passed, with this day', decimals: 1, suffix: '%' },
  { id: 'written', label: 'Written as (ISO 8601 ordinal date)' },
]

export function calculate({ date }) {
  const { year, number, length } = dayOfYear(readDay(date))
  return {
    number,
    left: length - number,
    length: `${length} days${length === 366 ? ' (a leap year)' : ''}`,
    passed: (number / length) * 100,
    written: `${String(year).padStart(4, '0')}-${String(number).padStart(3, '0')}`,
  }
}

export const examples = [
  {
    values: { date: '2026-01-31' },
    results: {
      number: 31,
      left: 334,
      length: '365 days',
      passed: 8.493150684931507,
      written: '2026-031',
    },
  },
  {
    values: { date: '2024-12-31' },
    results: {
      number: 366,
      left: 0,
      length: '366 days (a leap year)',
      passed: 100,
      written: '2024-366',
    },
  },
  {
    values: { date: '2026-03-01' },
    results: {
      number: 60,
      left: 305,
      length: '365 days',
      passed: 16.43835616438356,
      written: '2026-060',
    },
  },
  {
    values: { date: '2024-03-01' },
    results: {
      number: 61,
      left: 305,
      length: '366 days (a leap year)',
      passed: 16.666666666666664,
      written: '2024-061',
    },
  },
]

export const invalid = [{ values: { date: '2026-02-29' } }, { values: { date: 'day 31' } }]
