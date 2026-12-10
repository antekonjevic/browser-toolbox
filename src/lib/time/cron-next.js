// When a cron expression runs next: the moments after a given one at which
// the clocks of a time zone show a time that the expression names.
import { ToolError } from '#toolkit/tool-error.js'
import { CRON_FIELDS, daysMustBothMatch } from './cron.js'
import { zoneOffset, zoneParts, zoneTimeToMs } from './zones.js'

const SECOND = 1000
const MINUTE = 60 * SECOND
// How far ahead a run is looked for. The rarest dates, such as a fifth Monday
// in February, come back within 40 years.
const YEARS_AHEAD = 100

const FIELD = Object.fromEntries(CRON_FIELDS.map((field) => [field.id, field]))
const DAY = 24 * 60 * MINUTE

/** Whether a number is named by the plain parts of a field: values, ranges and steps. */
function named(items, value) {
  return items.some((item) => {
    if (item.kind === 'any') return true
    if (item.kind === 'value') return item.value === value
    if (item.kind === 'range') return value >= item.from && value <= item.to
    if (item.kind === 'step') {
      return value >= item.from && value <= item.to && (value - item.from) % item.step === 0
    }
    return false
  })
}

/** The numbers of a field that a parsed field names. */
function valuesOf(field, id) {
  const all = []
  for (let value = FIELD[id].min; value <= FIELD[id].max; value++) {
    if (named(field.items, value)) all.push(value)
  }
  return new Set(all)
}

const daysIn = (year, month) => new Date(Date.UTC(year, month, 0)).getUTCDate()
const weekdayOf = (year, month, day) => new Date(Date.UTC(year, month - 1, day)).getUTCDay()

/** The working day (Monday to Friday) of the same month that is nearest to a day. */
function nearestWeekday(year, month, day) {
  const weekday = weekdayOf(year, month, day)
  if (weekday === 6) return day === 1 ? 3 : day - 1
  if (weekday === 0) return day === daysIn(year, month) ? day - 2 : day + 1
  return day
}

function onDayOfMonth(items, year, month, day) {
  const last = daysIn(year, month)
  return (
    named(items, day) ||
    items.some((item) => {
      if (item.kind === 'last') return day === last
      if (item.kind === 'lastWeekday') return day === nearestWeekday(year, month, last)
      // In a month without the day, such as a 31st of June, the last day stands in for it.
      return (
        item.kind === 'nearest' && day === nearestWeekday(year, month, Math.min(item.value, last))
      )
    })
  )
}

function onDayOfWeek(items, year, month, day) {
  const weekday = weekdayOf(year, month, day)
  // Sunday is both 0 and 7.
  if (named(items, weekday) || (weekday === 0 && named(items, 7))) return true
  return items.some((item) => {
    if (item.value % 7 !== weekday) return false
    if (item.kind === 'lastDay') return day + 7 > daysIn(year, month)
    return item.kind === 'nth' && Math.ceil(day / 7) === item.nth
  })
}

/** Whether the expression runs on a date. */
function dayRule({ dayOfMonth, dayOfWeek }) {
  const both = daysMustBothMatch({ dayOfMonth, dayOfWeek })
  return (year, month, day) => {
    const onDate = onDayOfMonth(dayOfMonth.items, year, month, day)
    const onDay = onDayOfWeek(dayOfWeek.items, year, month, day)
    return both ? onDate && onDay : onDate || onDay
  }
}

const wallOf = (fake) => {
  const read = new Date(fake)
  return {
    year: read.getUTCFullYear(),
    month: read.getUTCMonth() + 1,
    day: read.getUTCDate(),
    hour: read.getUTCHours(),
    minute: read.getUTCMinutes(),
    second: read.getUTCSeconds(),
  }
}
const fakeOf = ({ year, month, day, hour, minute, second }) =>
  Date.UTC(year, month - 1, day, hour, minute, second)

/**
 * The moment at which the clocks of a zone show a time. A time the clocks
 * skip in spring is the moment they jump; one that comes twice in autumn is
 * the first.
 */
function momentOf(wall, zone) {
  const ms = zoneTimeToMs(wall, zone)
  if (fakeOf(zoneParts(ms, zone)) === fakeOf(wall)) return ms
  // Skipped: `ms` lies after the jump, by less than the clocks jumped.
  const after = zoneOffset(ms, zone)
  let late = ms
  let early = ms - (after - zoneOffset(fakeOf(wall) - DAY, zone)) * MINUTE
  while (late - early > SECOND) {
    const middle = Math.floor((early + late) / 2 / SECOND) * SECOND
    if (zoneOffset(middle, zone) === after) late = middle
    else early = middle
  }
  return late
}

/**
 * The next `count` moments (milliseconds since 1970) after `from` at which a
 * parsed cron expression runs in a zone (see findZone), earliest first. There
 * are fewer when the expression runs fewer times in the next 100 years, and
 * none when it never runs.
 */
export function nextRuns({ reboot, fields }, from, zone, count) {
  if (reboot) {
    throw new ToolError(
      '@reboot runs once when the system starts, not at a time on the clock, so there is nothing to list.',
    )
  }
  const seconds = fields.second ? valuesOf(fields.second, 'second') : new Set([0])
  const minutes = valuesOf(fields.minute, 'minute')
  const hours = valuesOf(fields.hour, 'hour')
  const months = valuesOf(fields.month, 'month')
  const onDay = dayRule(fields)
  const step = fields.second ? SECOND : MINUTE

  // Clock times are counted as if they were UTC, and turned into moments at the end.
  let clock = Math.floor(fakeOf(zoneParts(from, zone)) / step) * step + step
  const end = clock + YEARS_AHEAD * 366 * DAY
  const runs = []
  let last = from
  while (runs.length < count && clock < end) {
    const wall = wallOf(clock)
    const { year, month, day, hour, minute, second } = wall
    if (!months.has(month)) clock = Date.UTC(year, month, 1)
    else if (!onDay(year, month, day)) clock = Date.UTC(year, month - 1, day + 1)
    else if (!hours.has(hour)) clock = Date.UTC(year, month - 1, day, hour + 1)
    else if (!minutes.has(minute)) clock = Date.UTC(year, month - 1, day, hour, minute + 1)
    else if (!seconds.has(second)) clock += SECOND
    else {
      const moment = momentOf(wall, zone)
      // A time that comes twice, or several skipped ones, count once.
      if (moment > last) {
        runs.push(moment)
        last = moment
      }
      clock += step
    }
  }
  return runs
}
