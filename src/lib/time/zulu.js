// Zulu time: UTC the way the military and aviation write it.
import { ToolError } from '#toolkit/tool-error.js'
import { readClock } from './clock.js'
import { zoneParts, zoneTimeToMs } from './zones.js'

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']
const two = (n) => String(n).padStart(2, '0')

/** 1330Z */
export function zuluTime(ms) {
  const at = new Date(ms)
  return `${two(at.getUTCHours())}${two(at.getUTCMinutes())}Z`
}

/** 311330ZJAN26: the day, the time, Z, the month and two digits of the year. */
export function dateTimeGroup(ms) {
  const at = new Date(ms)
  const year = String(at.getUTCFullYear()).padStart(2, '0').slice(-2)
  return `${two(at.getUTCDate())}${zuluTime(ms)}${MONTHS[at.getUTCMonth()]}${year}`
}

const GROUP = /^(\d{2})(\d{2})(\d{2})\s*Z\s*([a-z]{3})?\s*(\d{4}|\d{2})?$/i

/**
 * The moment of a date-time group, or null when the text is not one. A group
 * without a month or a year means the current one.
 */
export function readDateTimeGroup(text, now = Date.now()) {
  const parts = GROUP.exec(text.trim())
  if (!parts) return null
  const today = new Date(now)
  const month = parts[4] ? MONTHS.indexOf(parts[4].toUpperCase()) : today.getUTCMonth()
  const year = parts[5]
    ? Number(parts[5]) + (parts[5].length === 2 ? 2000 : 0)
    : today.getUTCFullYear()
  const [day, hour, minute] = parts.slice(1, 4).map(Number)
  const at = new Date(0)
  at.setUTCFullYear(year, month, day)
  at.setUTCHours(hour, minute)
  if (month < 0 || at.getUTCDate() !== day || hour > 23 || minute > 59) {
    throw new ToolError(
      `“${text.trim()}” is not a date-time group that exists. It is the day, the time, Z, the month and the year, such as 311330ZJAN26.`,
    )
  }
  return at.getTime()
}

/**
 * A time of day ("2:30 PM", "1430") as the moment the clocks of a zone show
 * it today; null when the text is not a time of day.
 */
export function clockTimeIn(text, zone, now = Date.now()) {
  const time = readClock(text)
  // Bare digits are meant as a time; left alone they would be read as a year.
  if (!time && /^\d+\s*z?$/i.test(text.trim())) {
    throw new ToolError(
      `“${text.trim()}” is not a time of day. Write it as 1430, 14:30 or 2:30 PM.`,
    )
  }
  if (!time) return null
  const { year, month, day } = zoneParts(now, zone)
  return zoneTimeToMs(
    { year, month, day, hour: time.hour, minute: time.minute, second: time.second },
    zone,
  )
}
