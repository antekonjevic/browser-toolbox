import { eachLine } from '#lib/text/lines.js'
import { FILETIME_EPOCH, FILETIME_MAX, readFixedDecimal } from '#lib/time/filetime.js'
import { ToolError } from '#toolkit/tool-error.js'

export const inputLabel = 'Unix timestamps'
export const outputLabel = 'FILETIME values'

export const options = [
  {
    id: 'unit',
    type: 'select',
    label: 'The numbers count',
    data: [
      { value: 'auto', label: 'Told by their size' },
      { value: 'seconds', label: 'Seconds' },
      { value: 'milliseconds', label: 'Milliseconds' },
    ],
    default: 'auto',
  },
  {
    id: 'as',
    type: 'segmented',
    label: 'Write as',
    data: [
      { value: 'decimal', label: 'Decimal' },
      { value: 'hex', label: 'Hex' },
    ],
    default: 'decimal',
  },
]

// How many decimal places of each unit a FILETIME step is.
const PLACES = { seconds: 7, milliseconds: 4 }

export const run = (input, { unit, as }) =>
  eachLine(input, (line) => {
    // Up to 11 digits before the point are seconds, as in the timestamp converter.
    const digits = line.replace(/[\s,_-]/g, '').split('.')[0].length
    const counted = unit === 'auto' ? (digits <= 11 ? 'seconds' : 'milliseconds') : unit
    const steps = readFixedDecimal(line, PLACES[counted])
    if (steps === null) {
      throw new ToolError(`“${line}” is not a timestamp. It is a number such as 1767283200.`)
    }
    const ticks = steps + FILETIME_EPOCH
    if (ticks < 0n || ticks > FILETIME_MAX) {
      throw new ToolError(
        `${line} ${counted} is outside what a FILETIME can hold: the years 1601 to 30828.`,
      )
    }
    return as === 'hex' ? `0x${ticks.toString(16).toUpperCase().padStart(16, '0')}` : String(ticks)
  })

export const examples = [
  { input: '1767283200\n0\n-11644473600', output: '134117568000000000\n116444736000000000\n0' },
  {
    input: '1767283200.1234567\n1767283200.5\n\n-0.0000001\n1767283200.12345678',
    output: '134117568001234567\n134117568005000000\n\n116444735999999999\n134117568001234567',
  },
  {
    input: '1767283200123\n1767283200123.4567\n1,767,283,200',
    output: '134117568001230000\n134117568001234567\n134117568000000000',
  },
  {
    input: '1767283200',
    options: { unit: 'milliseconds' },
    output: '116462408832000000',
  },
  {
    input: '1767283200\n-11644473600',
    options: { as: 'hex' },
    output: '0x01DC7B37AEC78000\n0x0000000000000000',
  },
]

export const invalid = [
  'last Tuesday',
  '1767283200,5',
  '1e9',
  '-11644473601',
  '9999999999999999',
  { input: '999999999999', options: { unit: 'seconds' } },
]
