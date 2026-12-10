// What an hourly wage comes to in a day, a week, a month and a year.
import { MONEY, toCents } from '#lib/money/money.js'
import { WORKING_TIME, payPeriods } from '#lib/money/pay.js'

export const inputs = [
  { id: 'rate', type: 'number', label: 'Pay an hour', default: 25, min: 0 },
  ...WORKING_TIME,
]

export const outputs = [
  { id: 'year', label: 'A year', ...MONEY },
  { id: 'month', label: 'A month (a twelfth of a year)', ...MONEY },
  { id: 'twoWeeks', label: 'Every two weeks', ...MONEY },
  { id: 'week', label: 'A week', ...MONEY },
  { id: 'day', label: 'A day', ...MONEY },
  { id: 'hoursYear', label: 'Hours a year', decimals: 1 },
]

export function calculate({ rate, ...time }) {
  const { year, month, twoWeeks, week, day, hoursYear } = payPeriods(rate * time.hours, time)
  return { year: toCents(year), month, twoWeeks, week, day, hoursYear }
}

export const examples = [
  {
    values: { rate: 25, hours: 40, weeks: 52, days: 5 },
    results: { year: 52000, month: 4333.33, twoWeeks: 2000, week: 1000, day: 200, hoursYear: 2080 },
  },
  {
    values: { rate: 18.5, hours: 37.5, weeks: 52, days: 5 },
    results: {
      year: 36075,
      month: 3006.25,
      twoWeeks: 1387.5,
      week: 693.75,
      day: 138.75,
      hoursYear: 1950,
    },
  },
  {
    values: { rate: 60, hours: 20, weeks: 46, days: 3 },
    results: { year: 55200, month: 4600, twoWeeks: 2400, week: 1200, day: 400, hoursYear: 920 },
  },
  {
    values: { rate: 7.25, hours: 40, weeks: 50, days: 5 },
    results: { year: 14500, month: 1208.33, twoWeeks: 580, week: 290, day: 58, hoursYear: 2000 },
  },
  {
    values: { rate: 0, hours: 40, weeks: 52, days: 5 },
    results: { year: 0, month: 0, twoWeeks: 0, week: 0, day: 0, hoursYear: 2080 },
  },
]

export const invalid = [
  { values: { hours: 0 } },
  { values: { weeks: 0 } },
  { values: { days: 0 } },
  { values: { rate: 1e307 } },
]
