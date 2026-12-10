// Local times as Zulu (UTC) time.
import { eachLine } from '#lib/text/lines.js'
import { formatMoment } from '#lib/time/timestamps.js'
import { ZONE_FIELD, findZone, readMomentIn } from '#lib/time/zones.js'
import { clockTimeIn, dateTimeGroup, zuluTime } from '#lib/time/zulu.js'

export const inputLabel = 'Local times (a time alone is today)'
export const outputLabel = 'Zulu times'

export const options = [
  {
    ...ZONE_FIELD,
    label: 'The times are in (a city, a zone or an offset; empty: your zone)',
    default: '',
  },
  {
    id: 'format',
    type: 'select',
    label: 'Write as',
    data: [
      { value: 'iso', label: 'ISO 8601 (2026-01-31T13:30:00Z)' },
      { value: 'time', label: 'Time (1330Z)' },
      { value: 'dtg', label: 'Date-time group (311330ZJAN26)' },
    ],
    default: 'iso',
  },
]

export function run(input, { zone: place, format }) {
  const zone = findZone(place)
  return eachLine(input, (line) => {
    const ms = clockTimeIn(line, zone) ?? readMomentIn(line, zone)
    if (format === 'time') return zuluTime(ms)
    return format === 'dtg' ? dateTimeGroup(ms) : formatMoment(ms)
  })
}

export const examples = [
  {
    input: '2026-01-31 14:30\n2026-07-31 14:30\n31 Jan 2026 09:00:00 -0500',
    options: { zone: 'Zagreb' },
    output: '2026-01-31T13:30:00Z\n2026-07-31T12:30:00Z\n2026-01-31T14:00:00Z',
  },
  {
    input: '2:30 PM\n0900\n\nmidnight',
    options: { zone: 'UTC+1', format: 'time' },
    output: '1330Z\n0800Z\n\n2300Z',
  },
  {
    input: '2026-01-31 14:30\n2026-12-31 19:45',
    options: { zone: 'New York', format: 'dtg' },
    output: '311930ZJAN26\n010045ZJAN27',
  },
  { input: '2026-01-31 14:30:15 +05:30', output: '2026-01-31T09:00:15Z' },
]

export const invalid = [
  'someday',
  '25:00',
  '2530',
  { input: '2026-01-31 14:30\n2026-02-30 10:00', options: { zone: 'Zagreb' } },
  { input: '14:30', options: { zone: 'Atlantis' } },
]
