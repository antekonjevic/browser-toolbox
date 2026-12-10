import { checkCommas } from '#lib/math/check-commas.js'
import { eachLine } from '#lib/text/lines.js'
import { FILETIME_EPOCH, FILETIME_MAX, fixedDecimal } from '#lib/time/filetime.js'
import { formatMoment } from '#lib/time/timestamps.js'
import { ToolError } from '#toolkit/tool-error.js'

export const inputLabel = 'FILETIME values'
export const outputLabel = 'Unix timestamps'

export const options = [
  {
    id: 'as',
    type: 'select',
    label: 'Write as',
    data: [
      { value: 'seconds', label: 'Unix seconds' },
      { value: 'milliseconds', label: 'Unix milliseconds' },
      { value: 'date', label: 'Date (ISO 8601, UTC)' },
    ],
    default: 'seconds',
  },
]

/** A FILETIME as people paste it: decimal, hex, or the two hex halves with a colon. */
function readFiletime(line) {
  checkCommas(line)
  const clean = line.replace(/[\s,_]/g, '')
  if (/^\d+$/.test(clean)) return BigInt(clean)
  const hex =
    /^(?:0x)?([0-9a-f]{1,8}):?([0-9a-f]{8})$/i.exec(clean) ?? /^0x()([0-9a-f]+)$/i.exec(clean)
  if (hex) return BigInt(`0x${hex[1]}${hex[2]}`)
  throw new ToolError(
    `“${line}” is not a FILETIME. It is a whole number such as 134117568000000000, or the same in hex such as 0x01DC7C5B5E2A8000.`,
  )
}

export const run = (input, { as }) =>
  eachLine(input, (line) => {
    const ticks = readFiletime(line)
    if (ticks > FILETIME_MAX) {
      throw new ToolError(
        `${line} is more than a FILETIME can hold (63 bits). Active Directory writes 9223372036854775807 for “never”.`,
      )
    }
    const unix = ticks - FILETIME_EPOCH
    if (as === 'seconds') return fixedDecimal(unix, 7)
    if (as === 'milliseconds') return fixedDecimal(unix, 4)
    // A date holds milliseconds; what is smaller is cut off, towards the past.
    const ms = unix / 10_000n - (unix < 0n && unix % 10_000n !== 0n ? 1n : 0n)
    return formatMoment(Number(ms))
  })

export const examples = [
  {
    input: '134117568000000000\n116444736000000000\n0',
    output: '1767283200\n0\n-11644473600',
  },
  {
    input: '134117568001234567\n134117568005000000\n\n116444735999999999',
    output: '1767283200.1234567\n1767283200.5\n\n-0.0000001',
  },
  {
    input: '0x01DC7B37AEC78000\n01DC7B37:AEC78000\n1dc7b37aec78000\n0x0',
    output: '1767283200\n1767283200\n1767283200\n-11644473600',
  },
  {
    input: '134117568001234567\n134,117,568,000,000,000',
    options: { as: 'milliseconds' },
    output: '1767283200123.4567\n1767283200000',
  },
  {
    input: '134117568001234567\n0\n116444735999999999\n116444735999990000\n9223372036854775807',
    options: { as: 'date' },
    output:
      '2026-01-01T16:00:00.123Z\n1601-01-01T00:00:00Z\n1969-12-31T23:59:59.999Z\n1969-12-31T23:59:59.999Z\n+030828-09-14T02:48:05.477Z',
  },
]

export const invalid = [
  'last Tuesday',
  '134117568000000,5',
  '-5',
  '13411756800.5',
  '9223372036854775808',
  '0xZZ',
  '1e17',
]
