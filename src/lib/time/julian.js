// Julian dates in both senses: the astronomers' count of days since noon on
// 24 November 4714 BC, and the year-and-day code that borrowed the name.
import { ToolError } from '#toolkit/tool-error.js'
import { dayOfYear, isLeapYear, toDay } from './dates.js'

const DAY_MS = 86_400_000
// The Julian Date of 1970-01-01 at midnight (UTC).
const UNIX_EPOCH = 2_440_587.5
// Modified Julian Dates count from midnight on 17 November 1858.
const MODIFIED = 2_400_000.5

export const JULIAN_KIND_FIELD = {
  id: 'kind',
  type: 'select',
  label: 'Kind of Julian date',
  data: [
    { value: 'short', label: 'Year and day, 5 digits (26031)' },
    { value: 'ordinal', label: 'Year and day, 7 digits (2026031)' },
    { value: 'jd', label: 'Julian Date of astronomers (2461071.5)' },
    { value: 'mjd', label: 'Modified Julian Date (61071)' },
  ],
  default: 'short',
}

/**
 * Which kind of Julian date a number is, told by its shape: five digits are a
 * year-and-day code, and so are seven with a day of the year at the end. A
 * number that starts with 24 is a Julian Date all the same (the years 1858
 * to 2132), as is everything else. A Modified Julian Date cannot be told.
 */
export function julianKind(text) {
  const clean = text.trim()
  if (/^\d{2}[-/. ]?\d{3}$/.test(clean)) return 'short'
  const long = /^\d{4}([-/. ]?)(\d{3})$/.exec(clean)
  if (!long) return 'jd'
  if (long[1]) return 'ordinal'
  const day = Number(long[2])
  return clean.startsWith('24') || day < 1 || day > 366 ? 'jd' : 'ordinal'
}

/** A moment as a Julian Date, to five decimals of a day (just under a second). */
export const msToJulian = (ms, modified = false) =>
  Number((ms / DAY_MS + UNIX_EPOCH - (modified ? MODIFIED : 0)).toFixed(5))

/** The moment of a Julian Date, to the second. */
export const julianToMs = (value, modified = false) =>
  Math.round((value + (modified ? MODIFIED : 0) - UNIX_EPOCH) * 86_400) * 1000

/** A day count as year and day of the year: 2026031, or 26031 when `short`. */
export function ordinalCode(day, short = false) {
  const { year, number } = dayOfYear(day)
  if (year < 0 || year > 9999) {
    throw new ToolError('A year-and-day code holds the years 0 to 9999 only.')
  }
  const written = short ? String(year % 100).padStart(2, '0') : String(year).padStart(4, '0')
  return written + String(number).padStart(3, '0')
}

/**
 * The day count of a year-and-day code. A two-digit year from 00 to 49 is
 * 2000 to 2049, and one from 50 to 99 is 1950 to 1999.
 */
export function readOrdinalCode(text, short = false) {
  const parts = (short ? /^(\d{2})[-/. ]?(\d{3})$/ : /^(\d{4})[-/. ]?(\d{3})$/).exec(text.trim())
  if (!parts) {
    throw new ToolError(
      short
        ? `“${text.trim()}” is not a 5-digit year-and-day code. It is two digits of the year and three of the day, such as 26031.`
        : `“${text.trim()}” is not a 7-digit year-and-day code. It is the year and three digits of the day, such as 2026031.`,
    )
  }
  const written = Number(parts[1])
  const year = short ? written + (written < 50 ? 2000 : 1900) : written
  const number = Number(parts[2])
  const length = isLeapYear(year) ? 366 : 365
  if (number < 1 || number > length) {
    throw new ToolError(
      `${text.trim()}: day ${number} is not a day of ${year}, which has ${length}.`,
    )
  }
  return toDay(year, 1, number)
}
