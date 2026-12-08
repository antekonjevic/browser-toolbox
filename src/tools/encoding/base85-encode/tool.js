import { encodeAscii85, encodeZ85 } from '#lib/binary/basen.js'
import { readBytes } from '#lib/binary/bytes.js'

export const outputLabel = 'Base85'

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
    label: 'Input is',
    data: [
      { value: 'text', label: 'Text' },
      { value: 'hex', label: 'Hex bytes' },
    ],
    default: 'text',
  },
  { id: 'delimiters', type: 'switch', label: 'Wrap Ascii85 in <~ ~>', default: false },
]

export function run(input, { variant, format, delimiters }) {
  const bytes = readBytes(input, format)
  return variant === 'z85' ? encodeZ85(bytes) : encodeAscii85(bytes, { delimiters })
}

export const examples = [
  { input: 'Hello, world!', output: '87cURD_*#TDfTZ)+T' },
  { input: 'Man is', options: { delimiters: true }, output: '<~9jqo^Bla~>' },
  {
    input: '86 4f d2 6f b5 59 f7 5b',
    options: { variant: 'z85', format: 'hex' },
    output: 'HelloWorld',
  },
]

export const invalid = [{ input: 'abc', options: { variant: 'z85' } }]
