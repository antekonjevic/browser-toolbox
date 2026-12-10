// Calendar dates without a time of day or a time zone. A date is a count of
// whole days since 1970-01-01, which makes differences plain subtraction.
import { ToolError } from '#toolkit/tool-error.js'

const DAY_MS = 86_400_000

export const WEEKDAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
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

const two = (n) => String(n).padStart(2, '0')

/** The day count of a year, month (1 to 12) and day; days past the end of a month roll over. */
export function toDay(year, month, date) {
  // Date.UTC reads years below 100 as 19xx; setUTCFullYear does not.
  const moment = new Date(0)
  moment.setUTCFullYear(year, month - 1, date)
  return moment.getTime() / DAY_MS
}

/** The year, month (1 to 12), day of the month and weekday (0 is Sunday) of a day count. */
export function dayParts(day) {
  const moment = new Date(day * DAY_MS)
  return {
    year: moment.getUTCFullYear(),
    month: moment.getUTCMonth() + 1,
    date: moment.getUTCDate(),
    weekday: moment.getUTCDay(),
  }
}

/** Today in the computer's own time zone, as a day count. */
export function localToday(now = new Date()) {
  return toDay(now.getFullYear(), now.getMonth() + 1, now.getDate())
}

/** A date written as 2026-01-31, as a day count. An empty text is today. `name` is for the error. */
export function readDay(text, name = 'The date', now = new Date()) {
  const trimmed = text.trim()
  if (trimmed === '') return localToday(now)
  const parts = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(trimmed)
  const [year, month, date] = (parts ?? []).slice(1).map(Number)
  const day = parts ? toDay(year, month, date) : NaN
  const found = parts && dayParts(day)
  // A day that does not exist (February 30, month 13) rolls over into another month.
  if (!parts || found.date !== date || found.month !== month) {
    throw new ToolError(`${name} is not a date. Write it as year-month-day, such as 2026-01-31.`)
  }
  return day
}

/** 2026-01-31 */
export function writeDay(day) {
  const { year, month, date } = dayParts(day)
  return `${String(year).padStart(4, '0')}-${two(month)}-${two(date)}`
}

/** Saturday, 31 January 2026 */
export function longDay(day) {
  const { year, month, date, weekday } = dayParts(day)
  return `${WEEKDAY_NAMES[weekday]}, ${date} ${MONTHS[month - 1]} ${year}`
}

export const isLeapYear = (year) => (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0

/** Which day of its year a date is (1 January is 1), and how long that year is. */
export function dayOfYear(day) {
  const { year } = dayParts(day)
  return { year, number: day - toDay(year, 1, 1) + 1, length: isLeapYear(year) ? 366 : 365 }
}

/**
 * The ISO 8601 week of a date: weeks start on Monday, and week 1 is the one
 * with the year's first Thursday. The first and last days of a year can
 * belong to a week of the year next to it.
 */
export function isoWeek(day) {
  const weekday = dayParts(day).weekday || 7
  const thursday = day - weekday + 4
  const { year } = dayParts(thursday)
  return {
    year,
    week: Math.floor((thursday - toDay(year, 1, 1)) / 7) + 1,
    weekday,
    monday: day - weekday + 1,
  }
}

/** How many ISO weeks a year has: 53 when it starts or (in a leap year) ends on a Thursday. */
export const isoWeeksInYear = (year) => isoWeek(toDay(year, 12, 28)).week

const monthLength = (year, month) => dayParts(toDay(year, month + 1, 0)).date

/** A date some months later (or earlier), on the same day of the month or the last one there is. */
export function addMonths(day, months) {
  const { year, month, date } = dayParts(day)
  const first = dayParts(toDay(year, month + months, 1))
  return toDay(first.year, first.month, Math.min(date, monthLength(first.year, first.month)))
}

/**
 * The time from one date to a later one as a calendar counts it: whole years,
 * then whole months, then days. 31 January to 1 March is 1 month and 1 day.
 */
export function calendarDiff(from, to) {
  const start = dayParts(from)
  const end = dayParts(to)
  let months = (end.year - start.year) * 12 + (end.month - start.month)
  // Not a whole month yet when the day of the month has not come round.
  if (addMonths(from, months) > to) months -= 1
  return {
    years: Math.floor(months / 12),
    months: months % 12,
    days: to - addMonths(from, months),
  }
}

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`

/** "2 years, 1 month and 3 days": the parts that are not zero, or "0 days". */
export function spellCalendarDiff({ years, months, days }) {
  const parts = [
    years && plural(years, 'year'),
    months && plural(months, 'month'),
    days && plural(days, 'day'),
  ].filter(Boolean)
  if (parts.length === 0) return '0 days'
  const last = parts.pop()
  return parts.length > 0 ? `${parts.join(', ')} and ${last}` : last
}

/** The choices for which days are not worked. The values list weekdays, 0 for Sunday. */
export const WEEKEND_FIELD = {
  id: 'weekend',
  type: 'select',
  label: 'Days off',
  data: [
    { value: '60', label: 'Saturday and Sunday' },
    { value: '56', label: 'Friday and Saturday' },
    { value: '0', label: 'Sunday only' },
    { value: '', label: 'None: every day counts' },
  ],
  default: '60',
}

const isOff = (day, weekend) => weekend.includes(String(dayParts(day).weekday))

/** The working days from `from` up to, but not counting, `to` (which is not earlier). */
export function workingDaysBetween(from, to, weekend = '60') {
  const weeks = Math.floor((to - from) / 7)
  let count = weeks * (7 - weekend.length)
  for (let day = from + weeks * 7; day < to; day++) if (!isOff(day, weekend)) count += 1
  return count
}

/**
 * The date a number of working days after a date (before it, when negative).
 * The starting day is not counted, as in a spreadsheet's WORKDAY; with 0 the
 * answer is the starting day itself.
 */
export function addWorkingDays(start, count, weekend = '60') {
  const step = Math.sign(count)
  const perWeek = 7 - weekend.length
  const weeks = Math.trunc(Math.abs(count) / perWeek)
  // From a day off, the count starts at the working day before it (going
  // back: after it). Whole weeks then land on a working day again.
  let day = start
  while (step !== 0 && isOff(day, weekend)) day -= step
  day += step * weeks * 7
  for (let left = Math.abs(count) - weeks * perWeek; left > 0;) {
    day += step
    if (!isOff(day, weekend)) left -= 1
  }
  return day
}
