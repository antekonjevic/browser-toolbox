import { SNOWFLAKE_EPOCHS, readSnowflake } from '#lib/crypto/id-times.js'
import { splitLines } from '#lib/text/lines.js'
import { formatMoment } from '#lib/time/timestamps.js'
import { ToolError } from '#toolkit/tool-error.js'

export const inputLabel = 'Snowflake IDs'
export const outputLabel = 'What they hold'

export const options = [
  {
    id: 'epoch',
    type: 'select',
    label: 'ID from',
    data: [
      { value: 'x', label: 'X (Twitter)' },
      { value: 'discord', label: 'Discord' },
      { value: 'custom', label: 'A service with the epoch below' },
    ],
    default: 'discord',
  },
  {
    id: 'custom',
    type: 'number',
    label: 'Other epoch, in Unix milliseconds',
    default: 0,
    min: 0,
    integer: true,
  },
]

// What each service calls the two machine fields and the counter.
const NAMES = {
  x: ['Data center', 'Worker', 'Sequence'],
  discord: ['Worker', 'Process', 'Increment'],
  custom: ['Machine, high 5 bits', 'Machine, low 5 bits', 'Sequence'],
}

export function run(input, { epoch, custom }) {
  const lines = splitLines(input).filter((line) => line.trim() !== '')
  if (lines.length === 0) throw new ToolError('Paste a Snowflake ID to decode.')
  const start = epoch === 'custom' ? custom : SNOWFLAKE_EPOCHS[epoch]
  const [high, low, sequence] = NAMES[epoch]
  return lines
    .map((line, i) => {
      try {
        const id = readSnowflake(line, start)
        return [
          line.trim(),
          `Time (UTC): ${formatMoment(id.ms)}`,
          `Unix time in milliseconds: ${id.ms}`,
          `${high}: ${id.high}`,
          `${low}: ${id.low}`,
          `${sequence}: ${id.sequence}`,
        ].join('\n')
      } catch (error) {
        if (lines.length > 1) error.message = `ID ${i + 1}: ${error.message}`
        throw error
      }
    })
    .join('\n\n')
}

export const examples = [
  // The example in Discord's documentation.
  {
    input: '175928847299117063',
    output:
      '175928847299117063\nTime (UTC): 2016-04-30T11:18:25.796Z\nUnix time in milliseconds: 1462015105796\nWorker: 1\nProcess: 0\nIncrement: 7',
  },
  {
    input: '1541815603606036480',
    options: { epoch: 'x' },
    output:
      '1541815603606036480\nTime (UTC): 2022-06-28T16:07:40.105Z\nUnix time in milliseconds: 1656432460105\nData center: 11\nWorker: 26\nSequence: 0',
  },
  {
    input: '4194304\n\n7000000000000000000',
    options: { epoch: 'custom', custom: 1700000000000 },
    output:
      '4194304\nTime (UTC): 2023-11-14T22:13:20.001Z\nUnix time in milliseconds: 1700000000001\nMachine, high 5 bits: 0\nMachine, low 5 bits: 0\nSequence: 0\n\n7000000000000000000\nTime (UTC): 2076-10-03T05:54:13.710Z\nUnix time in milliseconds: 3368930053710\nMachine, high 5 bits: 30\nMachine, low 5 bits: 0\nSequence: 0',
  },
]

export const invalid = ['abc', '-5', '99999999999999999999', '175928847299117063\n12x']
