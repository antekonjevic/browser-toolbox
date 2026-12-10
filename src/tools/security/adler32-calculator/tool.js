import { utf8 } from '#lib/binary/bytes.js'
import { adler32 } from '#lib/crypto/adler32.js'

export const inputLabel = 'Text'
export const outputLabel = 'Adler-32'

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

// Empty text has a checksum too: one.
export const runOnEmpty = true

export function run(input, { format }) {
  const checksum = adler32(utf8(input))
  return format === 'decimal' ? String(checksum) : checksum.toString(16).padStart(8, '0')
}

export const examples = [
  { input: 'Wikipedia', output: '11e60398' },
  { input: 'The quick brown fox jumps over the lazy dog', output: '5bdc0fda' },
  { input: '', output: '00000001' },
  { input: 'Wikipedia', options: { format: 'decimal' }, output: '300286872' },
  { input: 'Gr\u{fc}\u{df}e \u{1f44b}', output: '2b3906cb' },
]

export const invalid = []
