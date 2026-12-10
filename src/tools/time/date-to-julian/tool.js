// Dates as Julian dates: the astronomers' day count, or the year-and-day code.
import { eachLine } from '#lib/text/lines.js'
import { JULIAN_KIND_FIELD, msToJulian, ordinalCode } from '#lib/time/julian.js'
import { readMoment } from '#lib/time/timestamps.js'

export const inputLabel = 'Dates (UTC unless they name a zone)'
export const outputLabel = 'Julian dates'

export const options = [JULIAN_KIND_FIELD]

export const run = (input, { kind }) =>
  eachLine(input, (line) => {
    const ms = readMoment(line)
    if (kind === 'jd' || kind === 'mjd') return String(msToJulian(ms, kind === 'mjd'))
    return ordinalCode(Math.floor(ms / 86_400_000), kind === 'short')
  })

export const examples = [
  {
    input: '2026-01-31\n1999-12-31\n\n2005-02-01 09:00',
    output: '26031\n99365\n\n05032',
  },
  {
    input: '2026-01-31\n2024-12-31\n\n2026-03-01 09:00',
    options: { kind: 'ordinal' },
    output: '2026031\n2024366\n\n2026060',
  },
  {
    input: '2026-01-31\n2000-01-01 12:00\n1970-01-01\n2026-01-31 14:30:15',
    options: { kind: 'jd' },
    output: '2461071.5\n2451545\n2440587.5\n2461072.10434',
  },
  {
    input: '2026-01-31T14:30+01:00\n\n31 Jan 2026 18:00:00 GMT',
    options: { kind: 'jd' },
    output: '2461072.0625\n\n2461072.25',
  },
  {
    input: '2026-01-31\n1858-11-17\n2026-01-31 18:00',
    options: { kind: 'mjd' },
    output: '61071\n0\n61071.75',
  },
]

export const invalid = [
  'someday',
  '2026-02-30',
  '2026-01-31\n2026-13-01',
  '+012026-01-31',
  { input: 'someday', options: { kind: 'jd' } },
]
