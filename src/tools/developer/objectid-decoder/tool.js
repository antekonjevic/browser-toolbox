import { readObjectId } from '#lib/crypto/id-times.js'
import { splitLines } from '#lib/text/lines.js'
import { formatMoment } from '#lib/time/timestamps.js'
import { ToolError } from '#toolkit/tool-error.js'

export const inputLabel = 'ObjectIds'
export const outputLabel = 'What they hold'

export function run(input) {
  const lines = splitLines(input).filter((line) => line.trim() !== '')
  if (lines.length === 0) throw new ToolError('Paste an ObjectId to decode.')
  return lines
    .map((line, i) => {
      try {
        const { seconds, random, counter } = readObjectId(line)
        return [
          line.trim(),
          `Time (UTC): ${formatMoment(seconds * 1000)}`,
          `Unix timestamp: ${seconds}`,
          `Random value: ${random}`,
          `Counter: ${counter}`,
        ].join('\n')
      } catch (error) {
        if (lines.length > 1) error.message = `ObjectId ${i + 1}: ${error.message}`
        throw error
      }
    })
    .join('\n\n')
}

export const examples = [
  {
    input: '507f1f77bcf86cd799439011',
    output:
      '507f1f77bcf86cd799439011\nTime (UTC): 2012-10-17T21:13:27Z\nUnix timestamp: 1350508407\nRandom value: bcf86cd799\nCounter: 4427793',
  },
  {
    input: 'ObjectId("65A1B2C3D4E5F60718293A4B")\n\n000000000000000000000000',
    output:
      'ObjectId("65A1B2C3D4E5F60718293A4B")\nTime (UTC): 2024-01-12T21:44:35Z\nUnix timestamp: 1705095875\nRandom value: d4e5f60718\nCounter: 2701899\n\n000000000000000000000000\nTime (UTC): 1970-01-01T00:00:00Z\nUnix timestamp: 0\nRandom value: 0000000000\nCounter: 0',
  },
]

export const invalid = [
  '507f1f77bcf86cd79943901',
  '507f1f77bcf86cd79943901z',
  '507f1f77bcf86cd799439011\nnope',
]
