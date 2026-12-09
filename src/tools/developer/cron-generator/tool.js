import { describeCron, parseCron } from '#lib/time/cron.js'
import { ToolError } from '#toolkit/tool-error.js'

const DAYS = [
  ['1', 'Mon'],
  ['2', 'Tue'],
  ['3', 'Wed'],
  ['4', 'Thu'],
  ['5', 'Fri'],
  ['6', 'Sat'],
  ['0', 'Sun'],
]
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]
const timed = ({ every }) => ['day', 'week', 'month', 'year'].includes(every)

export const fields = [
  {
    id: 'every',
    type: 'select',
    label: 'Run',
    data: [
      { value: 'minutes', label: 'Every few minutes' },
      { value: 'hours', label: 'Every few hours' },
      { value: 'day', label: 'Every day' },
      { value: 'week', label: 'On days of the week' },
      { value: 'month', label: 'Every month' },
      { value: 'year', label: 'Once a year' },
    ],
    default: 'day',
  },
  {
    id: 'minutes',
    type: 'number',
    label: 'Every how many minutes',
    default: 15,
    min: 1,
    max: 59,
    integer: true,
    show: ({ every }) => every === 'minutes',
  },
  {
    id: 'hours',
    type: 'number',
    label: 'Every how many hours',
    default: 2,
    min: 1,
    max: 23,
    integer: true,
    show: ({ every }) => every === 'hours',
  },
  {
    id: 'minute',
    type: 'number',
    label: 'At minute',
    default: 0,
    min: 0,
    max: 59,
    integer: true,
    show: ({ every }) => every === 'hours',
  },
  {
    id: 'time',
    type: 'text',
    label: 'At (24-hour time)',
    default: '09:00',
    placeholder: '09:00',
    show: timed,
  },
  {
    id: 'days',
    type: 'chips',
    label: 'Days of the week',
    data: DAYS.map(([value, label]) => ({ value, label })),
    default: ['1', '2', '3', '4', '5'],
    show: ({ every }) => every === 'week',
  },
  {
    id: 'month',
    type: 'select',
    label: 'Month',
    data: MONTHS.map((label, i) => ({ value: String(i + 1), label })),
    default: '1',
    show: ({ every }) => every === 'year',
  },
  {
    id: 'day',
    type: 'number',
    label: 'Day of the month',
    default: 1,
    min: 1,
    max: 31,
    integer: true,
    show: ({ every }) => every === 'month' || every === 'year',
  },
]

export const outputs = [{ id: 'meaning', label: 'When it runs', wide: true }]
export const outputLabel = 'Cron expression'

/** Days as cron writes them: in week order, with neighbours joined into a range. */
function dayList(days) {
  const order = DAYS.map(([value]) => value)
  const chosen = order.filter((day) => days.includes(day))
  if (chosen.length === 0) throw new ToolError('Choose at least one day of the week.')
  if (chosen.length === 7) return '*'
  const runs = []
  for (const day of chosen) {
    const run = runs.at(-1)
    if (run && order.indexOf(run.at(-1)) === order.indexOf(day) - 1 && day !== '0') run.push(day)
    else runs.push([day])
  }
  return runs.map((run) => (run.length > 2 ? `${run[0]}-${run.at(-1)}` : run.join(','))).join(',')
}

function expression({ every, minutes, hours, minute, time, days, month, day }) {
  if (every === 'minutes') return `${minutes === 1 ? '*' : `*/${minutes}`} * * * *`
  if (every === 'hours') return `${minute} ${hours === 1 ? '*' : `*/${hours}`} * * *`
  const clock = /^\s*([01]?\d|2[0-3])[:.]([0-5]\d)\s*$/.exec(time)
  if (!clock)
    throw new ToolError(
      'Write the time as hours and minutes on the 24-hour clock, such as 09:00 or 17:30.',
    )
  const at = `${Number(clock[2])} ${Number(clock[1])}`
  if (every === 'day') return `${at} * * *`
  if (every === 'week') return `${at} * * ${dayList(days)}`
  if (every === 'month') return `${at} ${day} * *`
  const length = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1]
  if (day > length) throw new ToolError(`${MONTHS[month - 1]} has only ${length} days.`)
  return `${at} ${day} ${month} *`
}

export function build(values) {
  const cron = expression(values)
  const notes = []
  // Steps start again at 0 every hour or day, so the last gap can be shorter.
  if (values.every === 'minutes' && 60 % values.minutes !== 0) {
    notes.push(
      `60 is not a multiple of ${values.minutes}, so the last gap of every hour is shorter.`,
    )
  }
  if (values.every === 'hours' && 24 % values.hours !== 0) {
    notes.push(`24 is not a multiple of ${values.hours}, so the last gap of every day is shorter.`)
  }
  if (values.every === 'month' && values.day > 28) {
    notes.push(`Months without a day ${values.day} are skipped.`)
  }
  if (values.every === 'year' && values.month === '2' && values.day === 29) {
    notes.push('This runs in leap years only.')
  }
  return { text: cron, meaning: [describeCron(parseCron(cron)), ...notes].join(' ') }
}

export const examples = [
  { values: {}, output: { text: '0 9 * * *', meaning: 'At 09:00.' } },
  {
    values: { every: 'minutes', minutes: 15 },
    output: { text: '*/15 * * * *', meaning: 'Every 15 minutes.' },
  },
  {
    values: { every: 'minutes', minutes: 1 },
    output: { text: '* * * * *', meaning: 'Every minute.' },
  },
  {
    values: { every: 'minutes', minutes: 7 },
    output: {
      text: '*/7 * * * *',
      meaning:
        'Every 7 minutes. 60 is not a multiple of 7, so the last gap of every hour is shorter.',
    },
  },
  {
    values: { every: 'hours', hours: 6, minute: 30 },
    output: { text: '30 */6 * * *', meaning: 'At minute 30 of every 6th hour.' },
  },
  {
    values: { every: 'hours', hours: 1 },
    output: { text: '0 * * * *', meaning: 'At minute 0 of every hour.' },
  },
  {
    values: { every: 'hours', hours: 5 },
    output: {
      text: '0 */5 * * *',
      meaning:
        'At minute 0 of every 5th hour. 24 is not a multiple of 5, so the last gap of every day is shorter.',
    },
  },
  {
    values: { every: 'week', time: '8.05' },
    output: { text: '5 8 * * 1-5', meaning: 'At 08:05, on Monday through Friday.' },
  },
  {
    values: { every: 'week', time: '23:59', days: ['0', '6', '1', '3'] },
    output: {
      text: '59 23 * * 1,3,6,0',
      meaning: 'At 23:59, on Monday, Wednesday, Saturday and Sunday.',
    },
  },
  {
    values: { every: 'week', days: ['0', '1', '2', '3', '4', '5', '6'] },
    output: { text: '0 9 * * *', meaning: 'At 09:00.' },
  },
  {
    values: { every: 'week', days: ['5', '6', '0'] },
    output: { text: '0 9 * * 5,6,0', meaning: 'At 09:00, on Friday, Saturday and Sunday.' },
  },
  {
    values: { every: 'month', day: 31, time: '0:00' },
    output: {
      text: '0 0 31 * *',
      meaning: 'At 00:00, on day 31 of the month. Months without a day 31 are skipped.',
    },
  },
  {
    values: { every: 'month', day: 1 },
    output: { text: '0 9 1 * *', meaning: 'At 09:00, on day 1 of the month.' },
  },
  {
    values: { every: 'year', month: '12', day: 25, time: '18:30' },
    output: { text: '30 18 25 12 *', meaning: 'At 18:30, on day 25 of the month, in December.' },
  },
  {
    values: { every: 'year', month: '2', day: 29 },
    output: {
      text: '0 9 29 2 *',
      meaning: 'At 09:00, on day 29 of the month, in February. This runs in leap years only.',
    },
  },
]

export const invalid = [
  { values: { time: '25:00' } },
  { values: { time: 'noon' } },
  { values: { every: 'week', days: [] } },
  { values: { every: 'year', month: '4', day: 31 } },
]
