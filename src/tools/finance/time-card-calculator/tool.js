// Hours worked, from the start and the end of each shift.
import { militaryTime, readClock } from '#lib/time/clock.js'
import { MONEY, toCents } from '#lib/money/money.js'
import { ToolError } from '#toolkit/tool-error.js'

export const emptyShift = () => ({ start: '', end: '', rest: '' })
const shift = (start, end, rest) => ({ start, end, rest })

export const fields = [
  {
    id: 'shifts',
    type: 'items',
    label: 'Shifts',
    description: 'A shift that ends before it starts is a night shift: it ends the next day.',
    default: Array.from({ length: 5 }, () => shift('09:00', '17:30', '30')),
  },
  {
    id: 'rate',
    type: 'number',
    label: 'Hourly pay (optional)',
    default: null,
    optional: true,
    min: 0,
  },
]

export const outputs = [
  { id: 'total', label: 'Total hours' },
  { id: 'decimal', label: 'As a decimal', decimals: 2, suffix: ' hours' },
  { id: 'count', label: 'Shifts', decimals: 0 },
  { id: 'average', label: 'Average shift' },
  { id: 'pay', label: 'Pay', ...MONEY },
]

export const outputLabel = 'Each shift'

/** 485 → "8:05". */
export function hoursText(minutes) {
  const whole = Math.round(minutes)
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}

/** The minute of the day of a time as typed, in a row that is named in the error. */
function readTime(text, row, name) {
  const clock = readClock(text)
  if (!clock) {
    throw new ToolError(
      `Shift ${row}: \u{201c}${text.trim()}\u{201d} is not a time for the ${name}. Write it as 9:00, 17:30 or 5:30 PM.`,
    )
  }
  return {
    minute: clock.hour * 60 + clock.minute,
    text: militaryTime({ ...clock, seconds: false }, true),
  }
}

/** The minutes of a break as typed; nothing typed is no break. */
function readBreak(text, row) {
  const trimmed = String(text).trim()
  if (trimmed === '') return 0
  if (!/^\d+(\.\d+)?$/.test(trimmed)) {
    throw new ToolError(`Shift ${row}: the break is a number of minutes, such as 30.`)
  }
  return Number(trimmed)
}

export function build({ shifts, rate }) {
  const worked = []
  shifts.forEach((one, index) => {
    const row = index + 1
    const [start, end] = [one.start.trim(), one.end.trim()]
    // A row with nothing in it is not a shift yet.
    if (start === '' && end === '' && String(one.rest).trim() === '') return
    if (start === '' || end === '') {
      throw new ToolError(`Shift ${row} needs both a start and an end.`)
    }
    const from = readTime(start, row, 'start')
    const to = readTime(end, row, 'end')
    const rest = readBreak(one.rest, row)
    if (from.minute === to.minute) {
      throw new ToolError(`Shift ${row} starts and ends at the same time.`)
    }
    // An end before the start is on the next day: a night shift.
    const overnight = to.minute < from.minute
    const minutes = to.minute - from.minute + (overnight ? 1440 : 0) - rest
    if (minutes < 0) throw new ToolError(`Shift ${row}: the break is longer than the shift.`)
    worked.push({ row, from: from.text, to: to.text, rest, overnight, minutes })
  })
  if (worked.length === 0) {
    throw new ToolError('Fill in the start and the end of at least one shift.')
  }
  const total = worked.reduce((sum, one) => sum + one.minutes, 0)
  const lines = worked.map((one) => {
    const next = one.overnight ? ' the next day' : ''
    const rest = one.rest > 0 ? `, ${one.rest} min break` : ''
    return `Shift ${one.row}: ${one.from} to ${one.to}${next}${rest} = ${hoursText(one.minutes)} (${(one.minutes / 60).toFixed(2)} hours)`
  })
  return {
    total: hoursText(total),
    decimal: total / 60,
    count: worked.length,
    average: hoursText(total / worked.length),
    pay: rate === null ? 'No hourly pay given' : toCents((total / 60) * rate),
    text: lines.join('\n'),
  }
}

export const examples = [
  {
    values: {
      shifts: [
        shift('09:00', '17:30', '30'),
        shift('09:00', '17:30', '30'),
        shift('08:30', '18:00', '45'),
        shift('09:00', '13:00', ''),
      ],
      rate: 22.5,
    },
    note: 'Shifts: 09:00 to 17:30 twice, 08:30 to 18:00 and 09:00 to 13:00, with breaks. Hourly pay: 22.50',
    output: {
      total: '28:45',
      decimal: 28.75,
      count: 4,
      average: '7:11',
      pay: 646.88,
      text: 'Shift 1: 09:00 to 17:30, 30 min break = 8:00 (8.00 hours)\nShift 2: 09:00 to 17:30, 30 min break = 8:00 (8.00 hours)\nShift 3: 08:30 to 18:00, 45 min break = 8:45 (8.75 hours)\nShift 4: 09:00 to 13:00 = 4:00 (4.00 hours)',
    },
  },
  {
    values: {},
    output: {
      total: '40:00',
      decimal: 40,
      count: 5,
      average: '8:00',
      pay: 'No hourly pay given',
      text: 'Shift 1: 09:00 to 17:30, 30 min break = 8:00 (8.00 hours)\nShift 2: 09:00 to 17:30, 30 min break = 8:00 (8.00 hours)\nShift 3: 09:00 to 17:30, 30 min break = 8:00 (8.00 hours)\nShift 4: 09:00 to 17:30, 30 min break = 8:00 (8.00 hours)\nShift 5: 09:00 to 17:30, 30 min break = 8:00 (8.00 hours)',
    },
  },
  {
    values: {
      shifts: [shift('22:00', '06:00', '30'), shift('10 PM', '6:15 AM', '30'), emptyShift()],
    },
    output: {
      total: '15:15',
      decimal: 15.25,
      count: 2,
      average: '7:38',
      pay: 'No hourly pay given',
      text: 'Shift 1: 22:00 to 06:00 the next day, 30 min break = 7:30 (7.50 hours)\nShift 2: 22:00 to 06:15 the next day, 30 min break = 7:45 (7.75 hours)',
    },
  },
  {
    values: { shifts: [shift('0700', '1530', '0'), shift('7:05', '15:20', '20.5')], rate: 18 },
    output: {
      total: '16:25',
      decimal: 16.408333333333335,
      count: 2,
      average: '8:12',
      pay: 295.35,
      text: 'Shift 1: 07:00 to 15:30 = 8:30 (8.50 hours)\nShift 2: 07:05 to 15:20, 20.5 min break = 7:55 (7.91 hours)',
    },
  },
]

export const invalid = [
  { values: { shifts: [emptyShift()] } },
  { values: { shifts: [] } },
  { values: { shifts: [shift('09:00', '', '')] } },
  { values: { shifts: [shift('', '17:00', '')] } },
  { values: { shifts: [shift('', '', '30')] } },
  { values: { shifts: [shift('nine', '17:00', '')] } },
  { values: { shifts: [shift('09:00', '25:00', '')] } },
  { values: { shifts: [shift('09:00', '09:00', '')] } },
  { values: { shifts: [shift('09:00', '10:00', '90')] } },
  { values: { shifts: [shift('09:00', '17:00', 'half an hour')] } },
]
