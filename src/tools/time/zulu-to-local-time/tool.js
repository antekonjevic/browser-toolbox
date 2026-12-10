// Zulu (UTC) times as local time.
import { eachLine } from '#lib/text/lines.js'
import { standardTime } from '#lib/time/clock.js'
import { readMoment } from '#lib/time/timestamps.js'
import {
  ZONE_FIELD,
  clockTime,
  findZone,
  formatMomentIn,
  offsetLabel,
  zoneOffset,
  zoneParts,
  zoneStamp,
} from '#lib/time/zones.js'
import { clockTimeIn, readDateTimeGroup } from '#lib/time/zulu.js'

export const inputLabel = 'Zulu times (a time alone is today)'
export const outputLabel = 'Local times'

export const options = [
  {
    ...ZONE_FIELD,
    label: 'Local time zone (a city, a zone or an offset; empty: yours)',
    default: '',
  },
  {
    id: 'format',
    type: 'select',
    label: 'Write as',
    data: [
      { value: 'plain', label: 'Date and time (Sat 31 Jan 2026, 14:30)' },
      { value: 'iso', label: 'ISO 8601 (2026-01-31T14:30:00+01:00)' },
      { value: 'time', label: 'Time, 24-hour (14:30)' },
      { value: 'time12', label: 'Time, 12-hour (2:30 PM)' },
    ],
    default: 'plain',
  },
]

const UTC = { id: 'UTC', city: 'UTC', fixed: 0 }

export function run(input, { zone: place, format }) {
  const zone = findZone(place)
  return eachLine(input, (line) => {
    const ms = readDateTimeGroup(line) ?? clockTimeIn(line, UTC) ?? readMoment(line)
    if (format === 'iso') return formatMomentIn(ms, zone)
    if (format === 'plain') return `${zoneStamp(ms, zone)} (${offsetLabel(zoneOffset(ms, zone))})`
    const local = zoneParts(ms, zone)
    const time = format === 'time' ? clockTime(local) : standardTime({ ...local, seconds: false })
    // A time alone hides that the date is another one over there.
    const ahead = Math.sign(local.day - new Date(ms).getUTCDate())
    const steps = Math.sign(zoneOffset(ms, zone))
    return ahead === 0 ? time : `${time} (${steps > 0 ? 'next' : 'previous'} day)`
  })
}

export const examples = [
  {
    input: '2026-01-31T13:30Z\n311330ZJAN26\n2026-07-31 12:30\n010045ZJAN27',
    options: { zone: 'Zagreb' },
    output:
      'Sat 31 Jan 2026, 14:30 (UTC+1)\nSat 31 Jan 2026, 14:30 (UTC+1)\nFri 31 Jul 2026, 14:30 (UTC+2)\nFri 1 Jan 2027, 01:45 (UTC+1)',
  },
  {
    input: '311330ZJAN26\n2026-01-31 13:30:15',
    options: { zone: 'New York', format: 'iso' },
    output: '2026-01-31T08:30:00-05:00\n2026-01-31T08:30:15-05:00',
  },
  {
    input: '1330Z\n0030\n\n2345Z',
    options: { zone: 'UTC+1', format: 'time' },
    output: '14:30\n01:30\n\n00:45 (next day)',
  },
  {
    input: '1330Z\n0200Z\nnoon',
    options: { zone: 'UTC-5', format: 'time12' },
    output: '8:30 AM\n9:00 PM (previous day)\n7:00 AM',
  },
  { input: '2026-01-31T13:30Z', options: { zone: 'UTC' }, output: 'Sat 31 Jan 2026, 13:30 (UTC)' },
]

export const invalid = [
  'someday',
  '321330ZJAN26',
  '2530Z',
  { input: '1330Z', options: { zone: 'Atlantis' } },
]
