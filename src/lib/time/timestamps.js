// Unix timestamps and written dates, in both directions.
import { checkCommas } from '#lib/math/check-commas.js'
import { ToolError } from '#toolkit/tool-error.js'

// The latest and earliest moments a JavaScript date can hold, in milliseconds.
const LIMIT = 8.64e15
// How many places the decimal point moves to turn each unit into milliseconds.
const SHIFT = { seconds: 3, milliseconds: 0, microseconds: -3, nanoseconds: -6 }

/**
 * A timestamp as milliseconds. With `unit` "auto" the size of the number says
 * what it counts: up to 11 digits are seconds, 14 milliseconds, 17
 * microseconds, and more are nanoseconds.
 */
export function timestampToMs(text, unit = 'auto') {
  checkCommas(text)
  const clean = text.replace(/[\s,_]/g, '')
  const number = /^(-?)(\d+)(?:\.(\d+))?$/.exec(clean)
  if (!number) {
    throw new ToolError(`“${text.trim()}” is not a timestamp. It is a number such as 1767225600.`)
  }
  const [, sign, whole, fraction = ''] = number
  let found = unit
  if (unit === 'auto') {
    const digits = whole.length
    found =
      digits <= 11
        ? 'seconds'
        : digits <= 14
          ? 'milliseconds'
          : digits <= 17
            ? 'microseconds'
            : 'nanoseconds'
  }
  // The digits are split by hand: a number this long does not fit a float exactly.
  const digits = whole + fraction
  const point = Math.max(0, whole.length + SHIFT[found])
  let ms = BigInt(digits.padEnd(point, '0').slice(0, point) || '0')
  // What is left over is less than a millisecond; a moment before 1970 rounds down too.
  if (sign) ms = /[1-9]/.test(digits.slice(point)) ? -ms - 1n : -ms
  if (ms > LIMIT || ms < -LIMIT) {
    throw new ToolError(`${text.trim()} ${found} is further from 1970 than a date can be.`)
  }
  return { ms: Number(ms), unit: found }
}

const two = (n) => String(n).padStart(2, '0')
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** A year the way ISO 8601 writes it: four digits, or a sign and six outside 0 to 9999. */
const isoYear = (year) =>
  year >= 0 && year <= 9999
    ? String(year).padStart(4, '0')
    : `${year < 0 ? '-' : '+'}${String(Math.abs(year)).padStart(6, '0')}`

/** How far the computer's time zone is from UTC at a moment, in minutes (east is positive). */
export const localOffset = (ms) => 0 - new Date(ms).getTimezoneOffset()

/**
 * Writes a moment as text. `format` is "iso" (2026-01-01T00:00:00Z), "rfc"
 * (Thu, 01 Jan 2026 00:00:00 +0000) or "plain" (2026-01-01 00:00:00 UTC).
 * With `offset` (minutes east of UTC) the time is written for that zone.
 */
export function formatMoment(ms, { format = 'iso', offset = null } = {}) {
  // Shifting by the offset lets the UTC getters give the time in that zone.
  const shifted = new Date(ms + (offset ?? 0) * 60000)
  const size = Math.abs(offset ?? 0)
  const zone = `${offset < 0 ? '-' : '+'}${two(Math.floor(size / 60))}:${two(size % 60)}`
  const day = `${isoYear(shifted.getUTCFullYear())}-${two(shifted.getUTCMonth() + 1)}-${two(shifted.getUTCDate())}`
  const time = `${two(shifted.getUTCHours())}:${two(shifted.getUTCMinutes())}:${two(shifted.getUTCSeconds())}`
  const fraction = shifted.getUTCMilliseconds()
  const exact = fraction === 0 ? time : `${time}.${String(fraction).padStart(3, '0')}`
  if (format === 'rfc') {
    return `${WEEKDAYS[shifted.getUTCDay()]}, ${two(shifted.getUTCDate())} ${MONTHS[shifted.getUTCMonth()]} ${isoYear(shifted.getUTCFullYear())} ${time} ${zone.replace(':', '')}`
  }
  if (format === 'plain') return `${day} ${exact} ${offset === null ? 'UTC' : zone}`
  return `${day}T${exact}${offset === null ? 'Z' : zone}`
}

const ISO =
  /^([+-]\d{6}|\d{4})-(\d{2})-(\d{2})(?:[T\s]+(\d{1,2}):(\d{2})(?::(\d{2})(?:[.,](\d{1,9}))?)?)?\s*(Z|UTC|GMT|[+-]\d{2}(?::?\d{2})?)?$/i
const RFC =
  /^(?:[a-z]{3},?\s+)?(\d{1,2})\s+([a-z]{3})[a-z]*\.?\s+(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?\s*(Z|UTC?|GMT|[+-]\d{2}:?\d{2})?$/i
const ZONED = /(Z|UTC?|GMT|[+-]\d{2}:?\d{2})$/i

function zoneMinutes(zone) {
  if (!/^[+-]/.test(zone)) return 0
  const [, sign, hours, minutes = '0'] = /^([+-])(\d{2}):?(\d{2})?$/.exec(zone)
  return (sign === '-' ? -1 : 1) * (Number(hours) * 60 + Number(minutes))
}

/**
 * Reads a written date as milliseconds since 1970. ISO 8601 and RFC 2822
 * dates are read by rule; anything else is left to the browser. A date
 * without a zone is taken as UTC, or as local time with `local`.
 */
export function readMoment(text, { local = false } = {}) {
  const trimmed = text.trim()
  const problem = new ToolError(
    `“${trimmed}” is not a date this tool can read. Try 2026-01-31 14:30 or 31 Jan 2026 14:30:00 +0100.`,
  )
  const iso = ISO.exec(trimmed)
  const rfc = iso ? null : RFC.exec(trimmed)
  if (!iso && !rfc) {
    // Month names first, slashes and the like: the browser's own reader.
    const ms = Date.parse(local || ZONED.test(trimmed) ? trimmed : `${trimmed} UTC`)
    if (Number.isNaN(ms)) throw problem
    return ms
  }
  const [year, month, day, hour = 0, minute = 0, second = 0, fraction = '', zone] = iso
    ? [iso[1], Number(iso[2]), iso[3], iso[4], iso[5], iso[6], iso[7], iso[8]]
    : [
        rfc[3],
        MONTHS.indexOf(rfc[2][0].toUpperCase() + rfc[2].slice(1).toLowerCase()) + 1,
        rfc[1],
        rfc[4],
        rfc[5],
        rfc[6],
        '',
        rfc[7],
      ]
  const parts = [year, month - 1, day, hour, minute, second].map(Number)
  const date = new Date(0)
  date.setUTCFullYear(parts[0], parts[1], parts[2])
  date.setUTCHours(parts[3], parts[4], parts[5], Number(fraction.padEnd(3, '0').slice(0, 3)))
  // A date that does not exist (month 13, February 30) rolls over; refuse it.
  const exists =
    date.getUTCMonth() === parts[1] &&
    date.getUTCDate() === parts[2] &&
    date.getUTCHours() === parts[3] &&
    parts[4] < 60 &&
    parts[5] < 60
  if (!exists || month === 0) throw problem
  if (zone !== undefined) return date.getTime() - zoneMinutes(zone) * 60000
  if (!local) return date.getTime()
  // The same wall-clock time in the computer's own zone.
  return new Date(
    parts[0],
    parts[1],
    parts[2],
    parts[3],
    parts[4],
    parts[5],
    date.getUTCMilliseconds(),
  ).getTime()
}
