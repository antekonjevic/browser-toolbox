// A due date, and how far along the pregnancy is.
import { longDay, readDay } from '#lib/time/dates.js'
import { ToolError } from '#toolkit/tool-error.js'

// A pregnancy is counted as 280 days from the first day of the last period,
// with ovulation on day 14 of a cycle of 28 days.
const TERM = 280
// Days from each starting point to the due date.
const FROM = { conception: 266, ivf3: 263, ivf5: 261 }

export const inputs = [
  {
    id: 'method',
    type: 'select',
    label: 'Count from',
    data: [
      { value: 'period', label: 'First day of the last period' },
      { value: 'conception', label: 'Date of conception' },
      { value: 'ivf3', label: 'IVF transfer of a 3-day embryo' },
      { value: 'ivf5', label: 'IVF transfer of a 5-day embryo' },
    ],
    default: 'period',
  },
  { id: 'date', type: 'date', label: 'That date', default: '2026-01-01' },
  {
    id: 'cycle',
    type: 'number',
    label: 'Length of the cycle',
    default: 28,
    min: 20,
    max: 45,
    suffix: ' days',
    show: (values) => values.method === 'period',
  },
  { id: 'on', type: 'date', label: 'Weeks pregnant on (empty: today)', default: '' },
]

export const outputs = [
  { id: 'due', label: 'Due date' },
  { id: 'pregnant', label: 'Weeks pregnant' },
  { id: 'trimester', label: 'Trimester' },
  { id: 'left', label: 'Until the due date' },
  { id: 'conceived', label: 'Conceived around' },
]

const count = (number, word) => `${number} ${word}${number === 1 ? '' : 's'}`

export function calculate({ method, date, cycle, on }, now = new Date()) {
  if (date.trim() === '') throw new ToolError('Choose the date to count from.')
  const from = readDay(date, 'The date to count from')
  const today = readDay(on, 'The date to count the weeks on', now)
  if (method === 'period' && (cycle < 20 || cycle > 45)) {
    throw new ToolError('Enter a cycle from 20 to 45 days.')
  }
  // A longer cycle moves ovulation, and with it the due date, by the same number of days.
  const due = method === 'period' ? from + TERM + Math.round(cycle - 28) : from + FROM[method]
  const days = today - (due - TERM)
  const left = due - today
  let pregnant = `${count(Math.floor(days / 7), 'week')} ${count(days % 7, 'day')}`
  let trimester = 'First'
  if (days >= 14 * 7) trimester = 'Second'
  if (days >= 28 * 7) trimester = 'Third'
  if (days < 0) {
    pregnant = 'Not yet'
    trimester = 'Not yet'
  } else if (days > 44 * 7) {
    pregnant = 'More than 44 weeks'
    trimester = 'After the pregnancy'
  }
  return {
    due: longDay(due),
    pregnant,
    trimester,
    left: left >= 0 ? count(left, 'day') : `${count(-left, 'day')} past`,
    conceived: longDay(due - FROM.conception),
  }
}

export const examples = [
  {
    values: { method: 'period', date: '2026-01-01', cycle: 28, on: '2026-03-28' },
    results: {
      due: 'Thursday, 8 October 2026',
      pregnant: '12 weeks 2 days',
      trimester: 'First',
      left: '194 days',
      conceived: 'Thursday, 15 January 2026',
    },
  },
  {
    values: { method: 'period', date: '2026-01-01', cycle: 32, on: '2026-07-20' },
    results: {
      due: 'Monday, 12 October 2026',
      pregnant: '28 weeks 0 days',
      trimester: 'Third',
      left: '84 days',
      conceived: 'Monday, 19 January 2026',
    },
  },
  {
    values: { method: 'conception', date: '2026-02-14', on: '2026-09-01' },
    results: {
      due: 'Saturday, 7 November 2026',
      pregnant: '30 weeks 3 days',
      trimester: 'Third',
      left: '67 days',
      conceived: 'Saturday, 14 February 2026',
    },
  },
  {
    values: { method: 'ivf5', date: '2026-03-10', on: '2026-03-20' },
    results: {
      due: 'Thursday, 26 November 2026',
      pregnant: '4 weeks 1 day',
      trimester: 'First',
      left: '251 days',
      conceived: 'Thursday, 5 March 2026',
    },
  },
  {
    values: { method: 'ivf3', date: '2026-03-10', on: '2026-12-05' },
    results: {
      due: 'Saturday, 28 November 2026',
      pregnant: '41 weeks 0 days',
      trimester: 'Third',
      left: '7 days past',
      conceived: 'Saturday, 7 March 2026',
    },
  },
  {
    values: { method: 'period', date: '2026-06-01', on: '2026-05-01' },
    results: {
      due: 'Monday, 8 March 2027',
      pregnant: 'Not yet',
      trimester: 'Not yet',
      left: '311 days',
      conceived: 'Monday, 15 June 2026',
    },
  },
  {
    values: { method: 'period', date: '2024-01-01', on: '2026-01-01' },
    results: {
      due: 'Monday, 7 October 2024',
      pregnant: 'More than 44 weeks',
      trimester: 'After the pregnancy',
      left: '451 days past',
      conceived: 'Monday, 15 January 2024',
    },
  },
]

export const invalid = [
  { values: { date: '' } },
  { values: { date: '2026-02-30' } },
  { values: { cycle: 10 } },
  { values: { cycle: 60 } },
  { values: { on: 'soon' } },
]
