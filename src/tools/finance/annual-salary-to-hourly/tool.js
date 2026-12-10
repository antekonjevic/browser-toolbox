// What a yearly salary comes to by the hour, the day, the week and the month.
import { MONEY, toCents } from '#lib/money/money.js'
import { WORKING_TIME, payPeriods } from '#lib/money/pay.js'

export const inputs = [
  { id: 'salary', type: 'number', label: 'Salary a year', default: 52000, min: 0 },
  ...WORKING_TIME,
]

export const outputs = [
  { id: 'hour', label: 'An hour', ...MONEY },
  { id: 'day', label: 'A day', ...MONEY },
  { id: 'week', label: 'A week', ...MONEY },
  { id: 'twoWeeks', label: 'Every two weeks', ...MONEY },
  { id: 'month', label: 'A month (a twelfth of a year)', ...MONEY },
  { id: 'hoursYear', label: 'Hours a year', decimals: 1 },
]

export function calculate({ salary, ...time }) {
  const { hour, day, week, twoWeeks, month, hoursYear } = payPeriods(salary / time.weeks, time)
  return { hour: toCents(hour), day, week, twoWeeks, month, hoursYear }
}

export const examples = [
  {
    values: { salary: 52000, hours: 40, weeks: 52, days: 5 },
    results: { hour: 25, day: 200, week: 1000, twoWeeks: 2000, month: 4333.33, hoursYear: 2080 },
  },
  {
    values: { salary: 36075, hours: 37.5, weeks: 52, days: 5 },
    results: {
      hour: 18.5,
      day: 138.75,
      week: 693.75,
      twoWeeks: 1387.5,
      month: 3006.25,
      hoursYear: 1950,
    },
  },
  {
    values: { salary: 85000, hours: 45, weeks: 48, days: 5 },
    results: {
      hour: 39.35,
      day: 354.17,
      week: 1770.83,
      twoWeeks: 3541.67,
      month: 7083.33,
      hoursYear: 2160,
    },
  },
  {
    values: { salary: 24000, hours: 20, weeks: 52, days: 2.5 },
    results: {
      hour: 23.08,
      day: 184.62,
      week: 461.54,
      twoWeeks: 923.08,
      month: 2000,
      hoursYear: 1040,
    },
  },
  {
    values: { salary: 0, hours: 40, weeks: 52, days: 5 },
    results: { hour: 0, day: 0, week: 0, twoWeeks: 0, month: 0, hoursYear: 2080 },
  },
]

export const invalid = [{ values: { hours: 0 } }, { values: { weeks: 0 } }, { values: { days: 0 } }]
