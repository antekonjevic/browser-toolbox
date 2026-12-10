import { ToolError } from '#toolkit/tool-error.js'
import { splitLines } from '#lib/text/lines.js'
import { nextRuns } from '#lib/time/cron-next.js'
import { describeCron, parseCron } from '#lib/time/cron.js'
import { spellDuration } from '#lib/time/durations.js'
import {
  ZONE_FIELD,
  findZone,
  offsetLabel,
  readMomentIn,
  zoneLabel,
  zoneOffset,
  zoneParts,
  zoneStamp,
} from '#lib/time/zones.js'

export const inputLabel = 'Cron expression, or the lines of a crontab'
export const outputLabel = 'Next runs'

export const options = [
  {
    id: 'count',
    type: 'number',
    label: 'How many runs',
    default: 5,
    min: 1,
    max: 50,
    integer: true,
  },
  {
    id: 'from',
    type: 'text',
    label: 'Counted from (empty: now)',
    default: '',
    placeholder: '2026-01-31 14:30',
  },
  ZONE_FIELD,
]

// What a field of a cron expression is made of; a user name or a command is not.
const FIELD =
  /^([\d*?,/#-]|l|w|sun|mon|tue|wed|thu|fri|sat|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)+$/i

/** The expression at the start of a crontab line, without the command after it. */
function expressionOf(line) {
  const words = line.split(/\s+/)
  if (words[0].startsWith('@')) return words[0]
  const fields = words.findIndex((word) => !FIELD.test(word))
  return words.slice(0, fields < 0 ? words.length : Math.min(fields, 6)).join(' ')
}

/** "3 days 20 hours": the two largest parts of a length of time. */
const roughly = (seconds) => spellDuration(seconds).split(' ').slice(0, 4).join(' ')

function preview(expression, { from, zone, count }) {
  const cron = parseCron(expression)
  const runs = nextRuns(cron, from, zone, count)
  const two = (n) => String(n).padStart(2, '0')
  const stamps = runs.map((ms) => {
    const seconds = cron.fields.second ? `:${two(zoneParts(ms, zone).second)}` : ''
    // The distance from UTC is named where the clocks have changed since the start.
    const offset = zoneOffset(ms, zone)
    const changed = offset === zoneOffset(from, zone) ? '' : ` (${offsetLabel(offset)})`
    return `${zoneStamp(ms, zone)}${seconds}${changed}`
  })
  const width = Math.max(...stamps.map((stamp) => stamp.length))
  const rows = stamps.map(
    (stamp, i) => `${stamp.padEnd(width)}  in ${roughly((runs[i] - from) / 1000)}`,
  )
  if (runs.length === 0) rows.push('Never: no date in the next 100 years fits.')
  else if (runs.length < count) rows.push('No more runs in the next 100 years.')
  return [describeCron(cron), ...rows].join('\n')
}

// Each schedule is searched through the calendar; a long crontab would hold up the page.
const MOST_LINES = 200

export function run(input, { count, from: start, zone: place }, random, now) {
  const zone = findZone(place)
  // "Now" is taken to the second: nobody means the milliseconds.
  const from = start.trim() ? readMomentIn(start, zone) : Math.floor(now.getTime() / 1000) * 1000
  // Comments and the settings of a crontab (MAILTO=…) are not schedules.
  const entries = splitLines(input)
    .map((line, i) => ({ text: line.trim(), number: i + 1 }))
    .filter(({ text }) => text !== '' && !/^(#|\w+\s*=)/.test(text))
  if (entries.length === 0) return ''
  if (entries.length > MOST_LINES) {
    throw new ToolError(
      `This is a crontab of ${entries.length} schedules. Up to ${MOST_LINES} are worked out at a time.`,
    )
  }
  const blocks = entries.map(({ text, number }) => {
    const expression = expressionOf(text)
    try {
      const block = preview(expression, { from, zone, count })
      return entries.length > 1 ? `${expression}\n${block}` : block
    } catch (error) {
      if (entries.length > 1) error.message = `Line ${number}: ${error.message}`
      throw error
    }
  })
  const seconds =
    from % 60000 === 0 ? '' : `:${String(zoneParts(from, zone).second).padStart(2, '0')}`
  const header = `Counted from ${zoneStamp(from, zone)}${seconds}, ${zoneLabel(from, zone)} time.`
  return [header, ...blocks].join('\n\n')
}

const FROM = { from: '2026-12-10 12:40' }

export const examples = [
  {
    input: '0 9 * * 1-5',
    options: FROM,
    output:
      'Counted from Thu 10 Dec 2026, 12:40, UTC time.\n\nAt 09:00, on Monday through Friday.\nFri 11 Dec 2026, 09:00  in 20 hours 20 minutes\nMon 14 Dec 2026, 09:00  in 3 days 20 hours\nTue 15 Dec 2026, 09:00  in 4 days 20 hours\nWed 16 Dec 2026, 09:00  in 5 days 20 hours\nThu 17 Dec 2026, 09:00  in 6 days 20 hours',
  },
  {
    input: '*/15 * * * *',
    options: { ...FROM, count: 4 },
    output:
      'Counted from Thu 10 Dec 2026, 12:40, UTC time.\n\nEvery 15 minutes.\nThu 10 Dec 2026, 12:45  in 5 minutes\nThu 10 Dec 2026, 13:00  in 20 minutes\nThu 10 Dec 2026, 13:15  in 35 minutes\nThu 10 Dec 2026, 13:30  in 50 minutes',
  },
  {
    input: '0 0 29 2 *',
    options: { ...FROM, count: 3 },
    output:
      'Counted from Thu 10 Dec 2026, 12:40, UTC time.\n\nAt 00:00, on day 29 of the month, in February.\nTue 29 Feb 2028, 00:00  in 445 days 11 hours\nSun 29 Feb 2032, 00:00  in 1906 days 11 hours\nFri 29 Feb 2036, 00:00  in 3367 days 11 hours',
  },
  {
    input: '30 2 * * *',
    options: { from: '2027-03-26 12:00', zone: 'Zagreb', count: 4 },
    output:
      'Counted from Fri 26 Mar 2027, 12:00, Zagreb (UTC+1) time.\n\nAt 02:30.\nSat 27 Mar 2027, 02:30          in 14 hours 30 minutes\nSun 28 Mar 2027, 03:00 (UTC+2)  in 1 day 14 hours\nMon 29 Mar 2027, 02:30 (UTC+2)  in 2 days 13 hours\nTue 30 Mar 2027, 02:30 (UTC+2)  in 3 days 13 hours',
  },
  {
    input: '30 1 * * *',
    options: { from: '2027-11-06 12:00', zone: 'New York', count: 3 },
    output:
      'Counted from Sat 6 Nov 2027, 12:00, New York (UTC-4) time.\n\nAt 01:30.\nSun 7 Nov 2027, 01:30          in 13 hours 30 minutes\nMon 8 Nov 2027, 01:30 (UTC-5)  in 1 day 14 hours\nTue 9 Nov 2027, 01:30 (UTC-5)  in 2 days 14 hours',
  },
  {
    input:
      '# backups\nMAILTO=ops@example.com\n0 5 * * 1 tar -zcf /var/backups/home.tgz /home/\n@daily root /usr/local/bin/rotate-logs',
    options: { ...FROM, count: 2 },
    output:
      'Counted from Thu 10 Dec 2026, 12:40, UTC time.\n\n0 5 * * 1\nAt 05:00, on Monday.\nMon 14 Dec 2026, 05:00  in 3 days 16 hours\nMon 21 Dec 2026, 05:00  in 10 days 16 hours\n\n@daily\nAt 00:00.\nFri 11 Dec 2026, 00:00  in 11 hours 20 minutes\nSat 12 Dec 2026, 00:00  in 1 day 11 hours',
  },
  {
    input: '0 0 13 * 5',
    options: { ...FROM, count: 4 },
    output:
      'Counted from Thu 10 Dec 2026, 12:40, UTC time.\n\nAt 00:00, on day 13 of the month or on Friday (either one is enough).\nFri 11 Dec 2026, 00:00  in 11 hours 20 minutes\nSun 13 Dec 2026, 00:00  in 2 days 11 hours\nFri 18 Dec 2026, 00:00  in 7 days 11 hours\nFri 25 Dec 2026, 00:00  in 14 days 11 hours',
  },
  {
    input: '0 0 */2 * 1',
    options: { ...FROM, count: 3 },
    output:
      'Counted from Thu 10 Dec 2026, 12:40, UTC time.\n\nAt 00:00, on every 2nd day of the month and on Monday (only on days that are both).\nMon 21 Dec 2026, 00:00  in 10 days 11 hours\nMon 11 Jan 2027, 00:00  in 31 days 11 hours\nMon 25 Jan 2027, 00:00  in 45 days 11 hours',
  },
  {
    input: '0 8 * * 1#1',
    options: { ...FROM, count: 3 },
    output:
      'Counted from Thu 10 Dec 2026, 12:40, UTC time.\n\nAt 08:00, on the first Monday of the month.\nMon 4 Jan 2027, 08:00  in 24 days 19 hours\nMon 1 Feb 2027, 08:00  in 52 days 19 hours\nMon 1 Mar 2027, 08:00  in 80 days 19 hours',
  },
  {
    input: '*/20 * * * * *',
    options: { from: '2026-12-10 12:40:30', count: 3 },
    output:
      'Counted from Thu 10 Dec 2026, 12:40:30, UTC time.\n\nEvery 20 seconds.\nThu 10 Dec 2026, 12:40:40  in 10 seconds\nThu 10 Dec 2026, 12:41:00  in 30 seconds\nThu 10 Dec 2026, 12:41:20  in 50 seconds',
  },
  {
    input: '0 0 31 2 *',
    options: FROM,
    output:
      'Counted from Thu 10 Dec 2026, 12:40, UTC time.\n\nAt 00:00, on day 31 of the month, in February.\nNever: no date in the next 100 years fits.',
  },
  {
    input: '0 0 * 2 1#5',
    options: FROM,
    output:
      'Counted from Thu 10 Dec 2026, 12:40, UTC time.\n\nAt 00:00, on the fifth Monday of the month, in February.\nMon 29 Feb 2044, 00:00  in 6289 days 11 hours\nMon 29 Feb 2072, 00:00  in 16516 days 11 hours\nMon 29 Feb 2112, 00:00  in 31125 days 11 hours\nNo more runs in the next 100 years.',
  },
]

export const invalid = [
  '@reboot',
  'every day at noon',
  '0 9 * *',
  '0 9 * * 1-5\n0 25 * * *',
  { input: '0 9 * * *', options: { zone: 'Atlantis' } },
  { input: '0 9 * * *', options: { from: 'someday' } },
  Array.from({ length: 201 }, (_, i) => `${i % 60} 9 * * *`).join('\n'),
]
