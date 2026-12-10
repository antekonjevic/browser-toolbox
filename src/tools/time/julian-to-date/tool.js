// Julian dates back to calendar dates.
import { checkCommas } from '#lib/math/check-commas.js'
import { eachLine } from '#lib/text/lines.js'
import { writeDay } from '#lib/time/dates.js'
import { JULIAN_KIND_FIELD, julianKind, julianToMs, readOrdinalCode } from '#lib/time/julian.js'
import { formatMoment } from '#lib/time/timestamps.js'
import { ToolError } from '#toolkit/tool-error.js'

export const inputLabel = 'Julian dates'
export const outputLabel = 'Dates (UTC)'

export const options = [
  {
    ...JULIAN_KIND_FIELD,
    label: 'The numbers are',
    data: [{ value: 'auto', label: 'Told by their shape' }, ...JULIAN_KIND_FIELD.data],
    default: 'auto',
  },
]

export const run = (input, { kind: chosen }) =>
  eachLine(input, (line) => {
    const kind = chosen === 'auto' ? julianKind(line) : chosen
    if (kind === 'ordinal' || kind === 'short') {
      return writeDay(readOrdinalCode(line, kind === 'short'))
    }
    // "2461071,5" may be meant as a half day: not read as 24610715.
    checkCommas(line)
    const clean = line.replace(/[\s,_]/g, '')
    if (!/^-?\d+(\.\d+)?$/.test(clean)) {
      throw new ToolError(
        chosen === 'auto'
          ? `“${line}” is not a Julian date. It is a year-and-day code such as 26031 or 2026031, or a number of days such as 2461071.5.`
          : `“${line}” is not a Julian Date. It is a number of days such as 2461071.5.`,
      )
    }
    const ms = julianToMs(Number(clean), kind === 'mjd')
    if (Math.abs(ms) > 8.64e15) {
      throw new ToolError(`${line} is further from today than a date can be.`)
    }
    return formatMoment(ms)
  })

export const examples = [
  {
    input: '26031\n2026031\n99365\n\n2026-060\n2461071.5\n2461072',
    output:
      '2026-01-31\n2026-01-31\n1999-12-31\n\n2026-03-01\n2026-01-31T00:00:00Z\n2026-01-31T12:00:00Z',
  },
  {
    input: '26031\n99365\n05032',
    options: { kind: 'short' },
    output: '2026-01-31\n1999-12-31\n2005-02-01',
  },
  {
    input: '2026031\n2024366\n\n2026-060\n2450123',
    options: { kind: 'ordinal' },
    output: '2026-01-31\n2024-12-31\n\n2026-03-01\n2450-05-03',
  },
  {
    input: '2461071.5\n2451545\n2440587.5\n2461072.10434',
    options: { kind: 'jd' },
    output:
      '2026-01-31T00:00:00Z\n2000-01-01T12:00:00Z\n1970-01-01T00:00:00Z\n2026-01-31T14:30:15Z',
  },
  {
    input: '0\n\n2,461,072.0625\n-1.5\n26031',
    options: { kind: 'jd' },
    output:
      '-004713-11-24T12:00:00Z\n\n2026-01-31T13:30:00Z\n-004713-11-23T00:00:00Z\n-004641-03-03T12:00:00Z',
  },
  {
    input: '61071\n0\n61071.75',
    options: { kind: 'mjd' },
    output: '2026-01-31T00:00:00Z\n1858-11-17T00:00:00Z\n2026-01-31T18:00:00Z',
  },
]

export const invalid = [
  'someday',
  '2461071,5',
  { input: '61071,25', options: { kind: 'mjd' } },
  '2026-01-31',
  '1e7',
  '99999999999',
  '26000',
  '26367',
  '2026-400',
  { input: 'someday', options: { kind: 'jd' } },
  { input: '2026366', options: { kind: 'ordinal' } },
  { input: '26031', options: { kind: 'ordinal' } },
  { input: '26000', options: { kind: 'short' } },
  { input: '61071\nx', options: { kind: 'mjd' } },
]
