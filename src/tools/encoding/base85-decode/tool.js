import { decodeAscii85, decodeZ85 } from '#lib/binary/basen.js'
import { showBytes } from '#lib/binary/bytes.js'

export const inputLabel = 'Base85'

export const options = [
  {
    id: 'variant',
    type: 'segmented',
    label: 'Variant',
    data: [
      { value: 'ascii85', label: 'Ascii85' },
      { value: 'z85', label: 'Z85' },
    ],
    default: 'ascii85',
  },
  {
    id: 'format',
    type: 'segmented',
    label: 'Output as',
    data: [
      { value: 'text', label: 'Text' },
      { value: 'hex', label: 'Hex bytes' },
    ],
    default: 'text',
  },
]

export const run = (input, { variant, format }) =>
  showBytes(variant === 'z85' ? decodeZ85(input) : decodeAscii85(input), format)

export const examples = [
  { input: '87cURD_*#TDfTZ)+T', output: 'Hello, world!' },
  { input: '<~9jqo^Bla~>', output: 'Man is' },
  {
    input: 'HelloWorld',
    options: { variant: 'z85', format: 'hex' },
    output: '86 4f d2 6f b5 59 f7 5b',
  },
]

export const invalid = ['uuuuu', 'v', { input: 'Hello~', options: { variant: 'z85' } }]
