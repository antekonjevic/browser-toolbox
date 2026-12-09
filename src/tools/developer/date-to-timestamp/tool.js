import { eachLine } from '#lib/text/lines.js'
import { readMoment } from '#lib/time/timestamps.js'

export const inputLabel = 'Dates'
export const outputLabel = 'Timestamps'

export const options = [
  {
    id: 'unit',
    type: 'segmented',
    label: 'Count in',
    data: [
      { value: 'seconds', label: 'Seconds' },
      { value: 'milliseconds', label: 'Milliseconds' },
    ],
    default: 'seconds',
  },
  {
    id: 'zone',
    type: 'segmented',
    label: 'A date without a time zone is in',
    data: [
      { value: 'utc', label: 'UTC' },
      { value: 'local', label: 'My time zone' },
    ],
    default: 'utc',
  },
]

export const run = (input, { unit, zone }) =>
  eachLine(input, (line) => {
    const ms = readMoment(line, { local: zone === 'local' })
    return String(unit === 'seconds' ? Math.floor(ms / 1000) : ms)
  })

export const examples = [
  { input: '2026-01-01T00:00:00Z', output: '1767225600' },
  {
    input:
      '2026-01-31\n2026-01-31 14:30\n2026-01-31T14:30:15.250+01:00\n\nSat, 31 Jan 2026 14:30:00 +0100\n31 January 2026 14:30 GMT\n1 Feb 2026',
    output: '1769817600\n1769869800\n1769866215\n\n1769866200\n1769869800\n1769904000',
  },
  {
    input: '2026-01-31T14:30:15.250Z\n1969-12-31 23:59:59',
    options: { unit: 'milliseconds' },
    output: '1769869815250\n-1000',
  },
  // Tests run in UTC, so "my time zone" is UTC there.
  {
    input: '2026-01-31 14:30\n2026-01-31T14:30-05:00\nJanuary 31, 2026 14:30',
    options: { zone: 'local' },
    output: '1769869800\n1769887800\n1769869800',
  },
  {
    input:
      'January 31, 2026 14:30\nJan 31 2026 14:30 GMT+0100\n2026-01-31T14:30-0800\n+002026-01-31T14:30Z',
    output: '1769869800\n1769866200\n1769898600\n1769869800',
  },
]

export const invalid = [
  '2026-02-30',
  '2026-13-01',
  '2026-00-10',
  '2026-01-01 24:30',
  '2026-01-01 10:61',
  '2026-01-01T00:00:60Z',
  '31 Foo 2026',
  'next tuesday',
  '2026-01-01\nsoon',
]
