import { utf8 } from '#lib/binary/bytes.js'
import { crc32 } from '#lib/crypto/crc32.js'

export const inputLabel = 'Text'
export const outputLabel = 'CRC32'

export const options = [
  {
    id: 'format',
    type: 'segmented',
    label: 'Output format',
    data: [
      { value: 'hex', label: 'Hex' },
      { value: 'decimal', label: 'Decimal' },
    ],
    default: 'hex',
  },
]

// Empty text has a checksum too: zero.
export const runOnEmpty = true

export function run(input, { format }) {
  const checksum = crc32(utf8(input))
  return format === 'decimal' ? String(checksum) : checksum.toString(16).padStart(8, '0')
}

export const examples = [
  { input: 'The quick brown fox jumps over the lazy dog', output: '414fa339' },
  { input: '123456789', output: 'cbf43926' },
  { input: '', output: '00000000' },
  { input: '123456789', options: { format: 'decimal' }, output: '3421780262' },
]
