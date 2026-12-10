// The hours of a day when people in several time zones are all at work.
import { readClock } from '#lib/time/clock.js'
import { WEEKDAY_NAMES, dayParts, longDay, readDay, toDay } from '#lib/time/dates.js'
import { spellDuration } from '#lib/time/durations.js'
import {
  clockTime,
  findZone,
  findZones,
  zoneLabel,
  zoneParts,
  zoneTimeToMs,
} from '#lib/time/zones.js'
import { ToolError } from '#toolkit/tool-error.js'

export const outputs = [
  { id: 'day', label: 'Day', wide: true },
  { id: 'best', label: 'Everyone is at work', wide: true },
  { id: 'there', label: 'Which is', wide: true },
]
export const outputLabel = 'Hour by hour (* at work)'

export const fields = [
  { id: 'date', type: 'date', label: 'Day (empty: today)', default: '' },
  {
    id: 'home',
    type: 'text',
    label: 'Your time zone (a city, a zone or an offset; empty: this computer’s)',
    default: '',
    placeholder: 'Zagreb, New York, UTC+2',
  },
  {
    id: 'others',
    type: 'textarea',
    label: 'The others are in (one place on each line)',
    default: 'New York\nLondon',
    required: true,
    rows: 4,
  },
  { id: 'start', type: 'text', label: 'The working day starts at', default: '9:00' },
  { id: 'end', type: 'text', label: 'The working day ends at', default: '17:00' },
]

const QUARTER = 900_000
const HOUR = 3_600_000

function minuteOfDay(text, name) {
  const time = readClock(text)
  if (!time) {
    throw new ToolError(`${name} is not a time of day. Write it as 9:00, 17:30 or 5 PM.`)
  }
  return time.hour * 60 + time.minute
}

export function build({ date, home: place, others, start, end }, random, now) {
  const home = findZone(place)
  const zones = [home, ...findZones(others)]
  if (zones.length === 1) throw new ToolError('Type at least one place where the others are.')
  const from = minuteOfDay(start, 'The start of the working day')
  const until = minuteOfDay(end, 'The end of the working day')
  if (until <= from) throw new ToolError('The working day has to end after it starts.')

  // The day as the calendar at home has it, from midnight to midnight.
  const today = zoneParts(now.getTime(), home)
  const day = date.trim() ? readDay(date, 'The day') : toDay(today.year, today.month, today.day)
  const midnight = (count) => {
    const { year, month, date: dayOfMonth } = dayParts(count)
    return zoneTimeToMs({ year, month, day: dayOfMonth, hour: 0, minute: 0, second: 0 }, home)
  }
  const [opens, closes] = [midnight(day), midnight(day + 1)]

  const atWork = (ms, zone) => {
    const { hour, minute } = zoneParts(ms, zone)
    return hour * 60 + minute >= from && hour * 60 + minute < until
  }
  const everyone = (ms) => zones.every((zone) => atWork(ms, zone))

  // Stretches of quarter hours in which everyone is at work.
  const windows = []
  for (let ms = opens; ms < closes; ms += QUARTER) {
    if (!everyone(ms)) continue
    const last = windows.at(-1)
    if (last?.end === ms) last.end = ms + QUARTER
    else windows.push({ start: ms, end: ms + QUARTER })
  }
  const span = ({ start: first, end: last }, zone) =>
    `${clockTime(zoneParts(first, zone))} to ${clockTime(zoneParts(last, zone))}`
  const length = windows.reduce((sum, window) => sum + window.end - window.start, 0) / 1000
  const hours = `${clockTime(readClock(start))} to ${clockTime(readClock(end))}`

  const rows = [[...zones.map((zone) => zoneLabel(opens, zone)), '']]
  for (let ms = opens; ms < closes; ms += HOUR) {
    const cells = zones.map((zone) => {
      const parts = zoneParts(ms, zone)
      const stamp = `${WEEKDAY_NAMES[parts.weekday].slice(0, 3)} ${clockTime(parts)}`
      return atWork(ms, zone) ? `${stamp} *` : stamp
    })
    rows.push([...cells, everyone(ms) ? 'everyone' : ''])
  }
  const widths = zones.map((_, column) => Math.max(...rows.map((row) => row[column].length)))

  return {
    day: `${longDay(day)} in ${zoneLabel(opens, home)}; working hours ${hours}`,
    best:
      windows.length > 0
        ? `${windows.map((window) => span(window, home)).join(' and ')} in ${home.city} (${spellDuration(length)})`
        : `At no time on this day: the working days of the ${zones.length} places do not overlap.`,
    there:
      windows.length > 0
        ? zones
            .slice(1)
            .map(
              (zone) =>
                `${windows.map((window) => span(window, zone)).join(' and ')} in ${zone.city}`,
            )
            .join(', ')
        : 'The table shows who is at work at each hour.',
    text: rows
      .map((row) =>
        row
          .map((cell, column) => cell.padEnd(widths[column] ?? 0))
          .join('  ')
          .trimEnd(),
      )
      .join('\n'),
  }
}

export const examples = [
  {
    values: { date: '2026-01-31', home: 'Zagreb', others: 'New York\nLondon' },
    output: {
      day: 'Saturday, 31 January 2026 in Zagreb (UTC+1); working hours 09:00 to 17:00',
      best: '15:00 to 17:00 in Zagreb (2 hours)',
      there: '09:00 to 11:00 in New York, 14:00 to 16:00 in London',
      text: 'Zagreb (UTC+1)  New York (UTC-5)  London (UTC)\nSat 00:00       Fri 18:00         Fri 23:00\nSat 01:00       Fri 19:00         Sat 00:00\nSat 02:00       Fri 20:00         Sat 01:00\nSat 03:00       Fri 21:00         Sat 02:00\nSat 04:00       Fri 22:00         Sat 03:00\nSat 05:00       Fri 23:00         Sat 04:00\nSat 06:00       Sat 00:00         Sat 05:00\nSat 07:00       Sat 01:00         Sat 06:00\nSat 08:00       Sat 02:00         Sat 07:00\nSat 09:00 *     Sat 03:00         Sat 08:00\nSat 10:00 *     Sat 04:00         Sat 09:00 *\nSat 11:00 *     Sat 05:00         Sat 10:00 *\nSat 12:00 *     Sat 06:00         Sat 11:00 *\nSat 13:00 *     Sat 07:00         Sat 12:00 *\nSat 14:00 *     Sat 08:00         Sat 13:00 *\nSat 15:00 *     Sat 09:00 *       Sat 14:00 *   everyone\nSat 16:00 *     Sat 10:00 *       Sat 15:00 *   everyone\nSat 17:00       Sat 11:00 *       Sat 16:00 *\nSat 18:00       Sat 12:00 *       Sat 17:00\nSat 19:00       Sat 13:00 *       Sat 18:00\nSat 20:00       Sat 14:00 *       Sat 19:00\nSat 21:00       Sat 15:00 *       Sat 20:00\nSat 22:00       Sat 16:00 *       Sat 21:00\nSat 23:00       Sat 17:00         Sat 22:00',
    },
  },
  {
    // Nobody shares a working hour: the table still shows who is at work when.
    values: { date: '2026-01-31', home: 'Zagreb', others: 'Tokyo\nLos Angeles' },
    includes: {
      best: 'At no time on this day: the working days of the 3 places do not overlap.',
      there: 'The table shows who is at work at each hour.',
    },
  },
  {
    // Longer days and a zone on the half hour.
    values: { date: '2026-07-01', home: 'Honolulu', others: 'Mumbai', start: '7 AM', end: '21:30' },
    includes: {
      day: 'Wednesday, 1 July 2026 in Honolulu (UTC-10); working hours 07:00 to 21:30',
      best: '15:30 to 21:30 in Honolulu (6 hours)',
      there: '07:00 to 13:00 in Mumbai',
    },
  },
  {
    // Half a world apart, the long days meet twice.
    values: { date: '2026-07-01', home: 'UTC', others: 'UTC+12\nUTC', start: '6:00', end: '22:00' },
    includes: {
      day: 'Wednesday, 1 July 2026 in UTC; working hours 06:00 to 22:00',
      best: '06:00 to 10:00 and 18:00 to 22:00 in UTC (8 hours)',
      there:
        '18:00 to 22:00 and 06:00 to 10:00 in UTC+12, 06:00 to 10:00 and 18:00 to 22:00 in UTC',
    },
  },
  {
    // The clocks go forward in Zagreb on this day: it has 23 hours.
    values: { date: '2026-03-29', home: 'Zagreb', others: 'UTC+1' },
    includes: {
      best: '10:00 to 17:00 in Zagreb (7 hours)',
      there: '09:00 to 16:00 in UTC+1',
    },
  },
  {
    values: { home: 'Sydney', others: 'Auckland' },
    now: Date.UTC(2026, 11, 9, 22, 20, 30),
    includes: {
      day: 'Thursday, 10 December 2026 in Sydney (UTC+11); working hours 09:00 to 17:00',
      best: '09:00 to 15:00 in Sydney (6 hours)',
      there: '11:00 to 17:00 in Auckland',
    },
  },
]

export const invalid = [
  { values: { home: 'Atlantis' } },
  { values: { others: 'Zagreb\nAtlantis' } },
  { values: { others: ' \n ' } },
  { values: { start: 'early' } },
  { values: { end: 'late' } },
  { values: { start: '17:00', end: '9:00' } },
  { values: { date: '2026-02-30' } },
]
