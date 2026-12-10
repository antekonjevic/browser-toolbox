// ISO 8601 dates: the calendar date, the week date and the ordinal date.
import { eachLine } from '#lib/text/lines.js'
import { dayOfYear, isoWeek, toDay } from '#lib/time/dates.js'
import { ZONE_FIELD, findZone, formatMomentIn, readMomentIn, zoneParts } from '#lib/time/zones.js'

export const inputLabel = 'Dates'
export const outputLabel = 'ISO 8601'

export const options = [
  {
    id: 'form',
    type: 'select',
    label: 'Write as',
    data: [
      { value: 'datetime', label: 'Date and time (2026-01-31T14:30:00Z)' },
      { value: 'basic', label: 'Date and time, compact (20260131T143000Z)' },
      { value: 'date', label: 'Date (2026-01-31)' },
      { value: 'week', label: 'Week date (2026-W05-6)' },
      { value: 'ordinal', label: 'Ordinal date (2026-031)' },
    ],
    default: 'datetime',
  },
  ZONE_FIELD,
]

const pad = (n, length) => String(n).padStart(length, '0')

export function run(input, { form, zone: place }) {
  const zone = findZone(place)
  return eachLine(input, (line) => {
    const ms = readMomentIn(line, zone)
    const [date, time] = formatMomentIn(ms, zone).split('T')
    if (form === 'datetime') return `${date}T${time}`
    if (form === 'date') return date
    // The compact form drops the separators; the sign of the offset stays.
    if (form === 'basic') return `${date.replaceAll('-', '')}T${time.replaceAll(':', '')}`
    const { year, month, day } = zoneParts(ms, zone)
    const count = toDay(year, month, day)
    if (form === 'week') {
      const week = isoWeek(count)
      return `${pad(week.year, 4)}-W${pad(week.week, 2)}-${week.weekday}`
    }
    return `${pad(year, 4)}-${pad(dayOfYear(count).number, 3)}`
  })
}

export const examples = [
  {
    input: '31 Jan 2026 14:30\nSat, 31 Jan 2026 14:30:00 +0100\nJanuary 31, 2026 2:30 PM',
    output: '2026-01-31T14:30:00Z\n2026-01-31T13:30:00Z\n2026-01-31T14:30:00Z',
  },
  {
    input: '2026-01-31 14:30\n2026-07-31 14:30:15.250\n2026-01-31T14:30:00Z',
    options: { zone: 'Zagreb' },
    output: '2026-01-31T14:30:00+01:00\n2026-07-31T14:30:15.250+02:00\n2026-01-31T15:30:00+01:00',
  },
  {
    input: '2026-01-31 14:30',
    options: { form: 'basic', zone: 'New York' },
    output: '20260131T143000-0500',
  },
  {
    input: '2026-01-31 14:30\n\n1 Feb 2026',
    options: { form: 'basic' },
    output: '20260131T143000Z\n\n20260201T000000Z',
  },
  { input: '2026-01-31T23:30:00Z', options: { form: 'date', zone: 'Tokyo' }, output: '2026-02-01' },
  {
    input: '2026-01-31\n2027-01-01\n2024-12-30',
    options: { form: 'week' },
    output: '2026-W05-6\n2026-W53-5\n2025-W01-1',
  },
  {
    input: '2026-01-31\n2024-12-31\n2026-01-01',
    options: { form: 'ordinal' },
    output: '2026-031\n2024-366\n2026-001',
  },
  { input: '2026-01-31 14:30', options: { zone: '' }, output: '2026-01-31T14:30:00Z' },
]

export const invalid = [
  'someday',
  '2026-02-30',
  '2026-01-31\n31/31/2026',
  { input: '2026-01-31', options: { zone: 'Atlantis' } },
]
