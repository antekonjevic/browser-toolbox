// An age from a date of birth.
import {
  WEEKDAY_NAMES,
  addMonths,
  calendarDiff,
  dayParts,
  longDay,
  readDay,
  spellCalendarDiff,
} from '#lib/time/dates.js'
import { ToolError } from '#toolkit/tool-error.js'

export const inputs = [
  { id: 'born', type: 'date', label: 'Date of birth', default: '2000-01-01' },
  { id: 'on', type: 'date', label: 'Age on (empty: today)', default: '' },
]

export const outputs = [
  { id: 'age', label: 'Age' },
  { id: 'years', label: 'Whole years' },
  { id: 'months', label: 'In months' },
  { id: 'weeks', label: 'In weeks' },
  { id: 'days', label: 'In days' },
  { id: 'weekday', label: 'Born on a' },
  { id: 'next', label: 'Next birthday' },
]

export function calculate({ born, on }) {
  if (born.trim() === '') throw new ToolError('Choose the date of birth.')
  const birth = readDay(born, 'The date of birth')
  const day = readDay(on, 'The date to tell the age on')
  if (birth > day) {
    throw new ToolError('The date of birth is after the date to tell the age on.')
  }
  const age = calendarDiff(birth, day)
  // Someone born on 29 February has the birthday on the 28th in other years.
  const next = addMonths(birth, (age.years + 1) * 12)
  const wait = next - day
  return {
    age: spellCalendarDiff(age),
    years: age.years,
    months: age.years * 12 + age.months,
    weeks: Math.floor((day - birth) / 7),
    days: day - birth,
    weekday: WEEKDAY_NAMES[dayParts(birth).weekday],
    next: `${longDay(next)} (in ${wait} day${wait === 1 ? '' : 's'})`,
  }
}

export const examples = [
  {
    values: { born: '2000-01-01', on: '2026-01-31' },
    results: {
      age: '26 years and 30 days',
      years: 26,
      months: 312,
      weeks: 1361,
      days: 9527,
      weekday: 'Saturday',
      next: 'Friday, 1 January 2027 (in 335 days)',
    },
  },
  {
    values: { born: '1990-07-15', on: '2026-07-14' },
    results: {
      age: '35 years, 11 months and 29 days',
      years: 35,
      months: 431,
      weeks: 1878,
      days: 13148,
      weekday: 'Sunday',
      next: 'Wednesday, 15 July 2026 (in 1 day)',
    },
  },
  {
    values: { born: '2024-02-29', on: '2026-02-28' },
    results: {
      age: '2 years',
      years: 2,
      months: 24,
      weeks: 104,
      days: 730,
      weekday: 'Thursday',
      next: 'Sunday, 28 February 2027 (in 365 days)',
    },
  },
  {
    values: { born: '2026-01-31', on: '2026-01-31' },
    results: {
      age: '0 days',
      years: 0,
      months: 0,
      weeks: 0,
      days: 0,
      weekday: 'Saturday',
      next: 'Sunday, 31 January 2027 (in 365 days)',
    },
  },
]

export const invalid = [
  { values: { born: '' } },
  { values: { born: '2026-02-01', on: '2026-01-31' } },
  { values: { born: '2000-02-30' } },
  { values: { born: '2000-01-01', on: 'next year' } },
]
