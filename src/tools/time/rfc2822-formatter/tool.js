// Dates as email (RFC 2822, RFC 5322) and HTTP (RFC 9110) headers write them.
import { eachLine } from '#lib/text/lines.js'
import { formatMoment } from '#lib/time/timestamps.js'
import { ZONE_FIELD, findZone, formatMomentIn, readMomentIn } from '#lib/time/zones.js'

export const inputLabel = 'Dates'
export const outputLabel = 'RFC 2822'

export const options = [
  {
    id: 'style',
    type: 'select',
    label: 'Write as',
    data: [
      { value: 'rfc', label: 'Email date (Sat, 31 Jan 2026 14:30:00 +0100)' },
      { value: 'http', label: 'HTTP date, always GMT (Sat, 31 Jan 2026 13:30:00 GMT)' },
    ],
    default: 'rfc',
  },
  ZONE_FIELD,
]

export function run(input, { style, zone: place }) {
  const zone = findZone(place)
  return eachLine(input, (line) => {
    const ms = readMomentIn(line, zone)
    return style === 'http'
      ? formatMoment(ms, { format: 'rfc' }).replace(/\+0000$/, 'GMT')
      : formatMomentIn(ms, zone, 'rfc')
  })
}

export const examples = [
  {
    input: '2026-01-31 14:30\n2026-01-31T14:30:00+01:00\nJanuary 31, 2026',
    output:
      'Sat, 31 Jan 2026 14:30:00 +0000\nSat, 31 Jan 2026 13:30:00 +0000\nSat, 31 Jan 2026 00:00:00 +0000',
  },
  {
    input: '2026-01-31 14:30\n2026-07-04 09:05:07',
    options: { zone: 'New York' },
    output: 'Sat, 31 Jan 2026 14:30:00 -0500\nSat, 04 Jul 2026 09:05:07 -0400',
  },
  {
    input: '2026-01-31 14:30\n\n2026-01-31T14:30:00Z',
    options: { style: 'http', zone: 'Zagreb' },
    output: 'Sat, 31 Jan 2026 13:30:00 GMT\n\nSat, 31 Jan 2026 14:30:00 GMT',
  },
  {
    input: '2026-01-31 14:30',
    options: { zone: 'UTC+5:30' },
    output: 'Sat, 31 Jan 2026 14:30:00 +0530',
  },
]

export const invalid = ['someday', '2026-13-01', { input: '2026-01-31', options: { zone: 'Mars' } }]
