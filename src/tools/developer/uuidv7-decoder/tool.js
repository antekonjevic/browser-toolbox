import { readUuid } from '#lib/crypto/id-times.js'
import { splitLines } from '#lib/text/lines.js'
import { formatMoment } from '#lib/time/timestamps.js'
import { ToolError } from '#toolkit/tool-error.js'

export const inputLabel = 'UUIDs'
export const outputLabel = 'What they hold'

function describe(line) {
  const { uuid, version, made, ms, clockSequence, node } = readUuid(line)
  const lines = [uuid, `Version: ${version} (${made})`]
  if (ms === undefined) lines.push('Time: none; this version does not store one')
  else lines.push(`Time (UTC): ${formatMoment(ms)}`, `Unix time in milliseconds: ${ms}`)
  if (node) lines.push(`Clock sequence: ${clockSequence}`, `Node: ${node}`)
  return lines.join('\n')
}

export function run(input) {
  const lines = splitLines(input).filter((line) => line.trim() !== '')
  if (lines.length === 0) throw new ToolError('Paste a UUID to decode.')
  return lines
    .map((line, i) => {
      try {
        return describe(line)
      } catch (error) {
        if (lines.length > 1) error.message = `UUID ${i + 1}: ${error.message}`
        throw error
      }
    })
    .join('\n\n')
}

export const examples = [
  {
    input: '019b76da-a800-70a9-bf80-ed531e5ee7fc',
    output:
      '019b76da-a800-70a9-bf80-ed531e5ee7fc\nVersion: 7 (Unix time, then random bits)\nTime (UTC): 2026-01-01T00:00:00Z\nUnix time in milliseconds: 1767225600000',
  },
  // The test vectors of RFC 9562 for versions 1 and 6.
  {
    input: 'C232AB00-9414-11EC-B3C8-9F6BDECED846\n\n{1EC9414C-232A-6B00-B3C8-9F6BDECED846}',
    output:
      'c232ab00-9414-11ec-b3c8-9f6bdeced846\nVersion: 1 (time and the address of a network card)\nTime (UTC): 2022-02-22T19:22:22Z\nUnix time in milliseconds: 1645557742000\nClock sequence: 13256\nNode: 9f:6b:de:ce:d8:46\n\n1ec9414c-232a-6b00-b3c8-9f6bdeced846\nVersion: 6 (time, in sortable order, and a node)\nTime (UTC): 2022-02-22T19:22:22Z\nUnix time in milliseconds: 1645557742000\nClock sequence: 13256\nNode: 9f:6b:de:ce:d8:46',
  },
  {
    input:
      'urn:uuid:f47ac10b-58cc-4372-a567-0e02b2c3d479\n00000000-0000-0000-0000-000000000000\nffffffffffffffffffffffffffffffff\n0188a5e0-0000-9000-8000-000000000000',
    output:
      'f47ac10b-58cc-4372-a567-0e02b2c3d479\nVersion: 4 (random)\nTime: none; this version does not store one\n\n00000000-0000-0000-0000-000000000000\nVersion: 0 (the nil UUID)\nTime: none; this version does not store one\n\nffffffff-ffff-ffff-ffff-ffffffffffff\nVersion: 15 (the max UUID)\nTime: none; this version does not store one\n\n0188a5e0-0000-9000-8000-000000000000\nVersion: 9 (not a version in use)\nTime: none; this version does not store one',
  },
]

export const invalid = [
  'not-a-uuid',
  '019b76da-a800-70a9-bf80',
  '019b76da-a800-70a9-bf80-ed531e5ee7fc\nnope',
]
