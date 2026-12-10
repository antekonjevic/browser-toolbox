// Lengths of time added up and subtracted.
import { clockDuration, readDuration, spellDuration } from '#lib/time/durations.js'
import { finite } from '#toolkit/format.js'
import { ToolError } from '#toolkit/tool-error.js'

export const inputs = [
  {
    id: 'sum',
    type: 'text',
    label: 'Lengths of time, with + and - between them',
    default: '1h 30m + 45m',
    placeholder: '1h 30m + 45m - 10 minutes',
  },
  { id: 'times', type: 'number', label: 'Multiplied by', default: 1 },
]

export const outputs = [
  { id: 'total', label: 'Total' },
  { id: 'clock', label: 'As hours:minutes:seconds' },
  { id: 'days', label: 'In days', decimals: 4 },
  { id: 'hours', label: 'In hours', decimals: 4 },
  { id: 'minutes', label: 'In minutes', decimals: 2 },
  { id: 'seconds', label: 'In seconds', decimals: 3 },
]

/** The seconds of "1h 30m + 45m - 0:10". */
function addUp(text) {
  // A plus, a hyphen, or one of the dashes and the minus sign people paste.
  const parts = text.split(/([+\u{2212}\u{2013}\u{2014}-])/u)
  if (text.trim() === '') {
    throw new ToolError('Type the lengths of time to add up, such as 1h 30m + 45m.')
  }
  let seconds = 0
  for (let i = 0; i < parts.length; i += 2) {
    const sign = i === 0 || parts[i - 1] === '+' ? 1 : -1
    // A sum may open with a sign: "-10m + 1h".
    if (i === 0 && parts[i].trim() === '' && parts.length > 1) continue
    if (parts[i].trim() === '') {
      throw new ToolError(`A length of time is missing after “${parts[i - 1]}”.`)
    }
    seconds += sign * readDuration(parts[i])
  }
  return seconds
}

export function calculate({ sum, times }) {
  // To the millisecond, so that 0.1 s + 0.2 s is 0.3 s.
  const seconds = finite(Math.round(addUp(sum) * times * 1000) / 1000)
  return {
    total: spellDuration(seconds),
    clock: clockDuration(seconds),
    days: seconds / 86400,
    hours: seconds / 3600,
    minutes: seconds / 60,
    seconds,
  }
}

export const examples = [
  {
    values: { sum: '1h 30m + 45m' },
    results: {
      total: '2 hours 15 minutes',
      clock: '2:15:00',
      days: 0.09375,
      hours: 2.25,
      minutes: 135,
      seconds: 8100,
    },
  },
  {
    values: { sum: '17:30 - 9:00 - 45 min' },
    results: {
      total: '7 hours 45 minutes',
      clock: '7:45:00',
      days: 0.3229166666666667,
      hours: 7.75,
      minutes: 465,
      seconds: 27900,
    },
  },
  {
    values: { sum: '7h 45m', times: 5 },
    results: {
      total: '1 day 14 hours 45 minutes',
      clock: '38:45:00',
      days: 1.6145833333333333,
      hours: 38.75,
      minutes: 2325,
      seconds: 139500,
    },
  },
  {
    values: { sum: '-10m + 5 minutes 30 seconds' },
    results: {
      total: 'minus 4 minutes 30 seconds',
      clock: '-0:04:30',
      days: -0.003125,
      hours: -0.075,
      minutes: -4.5,
      seconds: -270,
    },
  },
  {
    values: { sum: '2 days 4 hours \u{2212} 1:30:15 \u{2013} 0.5s' },
    results: {
      total: '2 days 2 hours 29 minutes 44.5 seconds',
      clock: '50:29:45',
      days: 2.1039872685185186,
      hours: 50.495694444444446,
      minutes: 3029.741666666667,
      seconds: 181784.5,
    },
  },
  {
    values: { sum: '90s', times: 0 },
    results: { total: '0 seconds', clock: '0:00:00', days: 0, hours: 0, minutes: 0, seconds: 0 },
  },
]

export const invalid = [
  { values: { sum: '' } },
  { values: { sum: '   ' } },
  { values: { sum: '1h +' } },
  { values: { sum: '1h + + 2h' } },
  { values: { sum: '90' } },
  { values: { sum: '1h and a bit' } },
  { values: { sum: '1h', times: 1e308 } },
]
