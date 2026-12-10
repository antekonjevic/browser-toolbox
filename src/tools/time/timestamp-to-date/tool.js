import { eachLine } from '#lib/text/lines.js'
import { formatMoment, localOffset, timestampToMs } from '#lib/time/timestamps.js'

export const inputLabel = 'Timestamps'
export const outputLabel = 'Dates'

export const options = [
  {
    id: 'unit',
    type: 'select',
    label: 'The numbers count',
    data: [
      { value: 'auto', label: 'Told by their size' },
      { value: 'seconds', label: 'Seconds' },
      { value: 'milliseconds', label: 'Milliseconds' },
      { value: 'microseconds', label: 'Microseconds' },
      { value: 'nanoseconds', label: 'Nanoseconds' },
    ],
    default: 'auto',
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
  {
    id: 'zone',
    type: 'segmented',
    label: 'Time zone',
    data: [
      { value: 'utc', label: 'UTC' },
      { value: 'local', label: 'Mine' },
    ],
    default: 'utc',
  },
]

export const run = (input, { unit, format, zone }) =>
  eachLine(input, (line) => {
    const { ms } = timestampToMs(line, unit)
    return formatMoment(ms, { format, offset: zone === 'local' ? localOffset(ms) : null })
  })

export const examples = [
  { input: '1767225600', output: '2026-01-01T00:00:00Z' },
  {
    input: '0\n1767225600500\n\n1767225600000000\n1767225600123456789\n-86400',
    output:
      '1970-01-01T00:00:00Z\n2026-01-01T00:00:00.500Z\n\n2026-01-01T00:00:00Z\n2026-01-01T00:00:00.123Z\n1969-12-31T00:00:00Z',
  },
  { input: '1767225600.25', options: { format: 'rfc' }, output: 'Thu, 01 Jan 2026 00:00:00 +0000' },
  {
    input: '1767225600',
    options: { unit: 'milliseconds', format: 'plain' },
    output: '1970-01-21 10:53:45.600 UTC',
  },
  // Tests run in UTC, where local time is written with its offset.
  { input: '1769869800', options: { zone: 'local' }, output: '2026-01-31T14:30:00+00:00' },
  {
    input: '1769869800\n1769869800250',
    options: { zone: 'local', format: 'plain' },
    output: '2026-01-31 14:30:00 +00:00\n2026-01-31 14:30:00.250 +00:00',
  },
  {
    input: '1769869800',
    options: { zone: 'local', format: 'rfc' },
    output: 'Sat, 31 Jan 2026 14:30:00 +0000',
  },
  { input: '-62198755200\n99999999999', output: '-000001-01-01T00:00:00Z\n5138-11-16T09:46:39Z' },
]

export const invalid = ['yesterday', '1e10', '99999999999999999999999', '1767225600\n17672256oo']
