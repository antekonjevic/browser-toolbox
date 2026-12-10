// Dates as "3 days ago" and "in 2 weeks".
import { eachLine } from '#lib/text/lines.js'
import { relativeTime } from '#lib/time/relative.js'
import { ZONE_FIELD, findZone, readMomentIn } from '#lib/time/zones.js'

export const inputLabel = 'Dates'
export const outputLabel = 'Relative times'

export const options = [
  {
    id: 'from',
    type: 'text',
    label: 'Counted from (empty: now)',
    default: '',
    placeholder: '2026-01-31 14:30',
  },
  { ...ZONE_FIELD, label: 'Time zone of dates that name none (empty: yours)' },
]

export function run(input, { from, zone: place }) {
  const zone = findZone(place)
  const base = from.trim() ? readMomentIn(from, zone) : Date.now()
  return eachLine(input, (line) => relativeTime(readMomentIn(line, zone) / 1000, base))
}

const FROM = { from: '2026-01-31 14:30' }

export const examples = [
  {
    input: '2026-01-28 14:30\n2026-02-14\n2026-02-01 14:30\n31 Jan 2026 13:30\n2026-01-31 14:30',
    options: FROM,
    output: '3 days ago\nin 2 weeks\ntomorrow\n1 hour ago\nnow',
  },
  {
    input: '2025-01-31\n\n2036-06-15T00:00:00Z\n2026-01-31T14:30:45Z',
    options: FROM,
    output: 'last year\n\nin 10 years\nin 45 seconds',
  },
  {
    input: '2026-01-31 14:30\n2026-01-31T14:30:00Z',
    options: { from: '2026-01-31T14:30:00Z', zone: 'New York' },
    output: 'in 5 hours\nnow',
  },
]

export const invalid = [
  'someday',
  { input: '2026-01-31\n2026-02-31', options: FROM },
  { input: '2026-01-31', options: { from: 'the start' } },
  { input: '2026-01-31', options: { zone: 'Atlantis' } },
]
