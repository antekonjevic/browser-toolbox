// "3 days ago" and "in 2 weeks" as dates.
import { eachLine } from '#lib/text/lines.js'
import { readRelative } from '#lib/time/relative.js'
import {
  ZONE_FIELD,
  findZone,
  formatMomentIn,
  readMomentIn,
  shiftMomentIn,
} from '#lib/time/zones.js'
import { ToolError } from '#toolkit/tool-error.js'

export const inputLabel = 'Relative times'
export const outputLabel = 'Dates'

export const options = [
  {
    id: 'from',
    type: 'text',
    label: 'Counted from (empty: now)',
    default: '',
    placeholder: '2026-01-31 14:30',
  },
  {
    id: 'format',
    type: 'select',
    label: 'Write dates as',
    data: [
      { value: 'iso', label: 'ISO 8601 (2026-01-31T14:30:00Z)' },
      { value: 'rfc', label: 'RFC 2822 (Sat, 31 Jan 2026 14:30:00 +0000)' },
      { value: 'plain', label: 'Date and time (2026-01-31 14:30:00 UTC)' },
    ],
    default: 'iso',
  },
  ZONE_FIELD,
]

export function run(input, { from, format, zone: place }) {
  const zone = findZone(place)
  // "Now" is taken to the second: nobody means the milliseconds.
  const base = from.trim() ? readMomentIn(from, zone) : Math.floor(Date.now() / 1000) * 1000
  return eachLine(input, (line) => {
    const steps = readRelative(line)
    if (!steps) {
      throw new ToolError(
        `“${line}” is not a relative time. Write it as 3 days ago, in 2 weeks, tomorrow or next month.`,
      )
    }
    return formatMomentIn(shiftMomentIn(base, steps, zone), zone, format)
  })
}

const FROM = { from: '2026-01-31 14:30' }

export const examples = [
  {
    input: '3 days ago\nin 2 weeks\ntomorrow\nnext month\nan hour ago',
    options: FROM,
    output:
      '2026-01-28T14:30:00Z\n2026-02-14T14:30:00Z\n2026-02-01T14:30:00Z\n2026-02-28T14:30:00Z\n2026-01-31T13:30:00Z',
  },
  {
    input: 'now\n1 day and 2 hours ago\n\n+90s',
    options: { ...FROM, format: 'plain' },
    output: '2026-01-31 14:30:00 UTC\n2026-01-30 12:30:00 UTC\n\n2026-01-31 14:31:30 UTC',
  },
  {
    input: 'in 6 months\nlast year',
    options: { ...FROM, zone: 'Zagreb', format: 'rfc' },
    output: 'Fri, 31 Jul 2026 14:30:00 +0200\nFri, 31 Jan 2025 14:30:00 +0100',
  },
]

export const invalid = [
  '3 days',
  'someday',
  { input: 'tomorrow\nin a while', options: FROM },
  { input: 'tomorrow', options: { from: 'the start' } },
  { input: 'tomorrow', options: { zone: 'Atlantis' } },
]
