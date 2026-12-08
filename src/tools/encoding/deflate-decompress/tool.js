import { base64ToBytes } from '#lib/binary/base64.js'
import { parseBytes, showBytes } from '#lib/binary/bytes.js'
import { decompress } from '#lib/binary/compression.js'

export const inputLabel = 'Deflate data'

export const options = [
  {
    id: 'encoding',
    type: 'segmented',
    label: 'Input is',
    data: [
      { value: 'base64', label: 'Base64' },
      { value: 'hex', label: 'Hex' },
    ],
    default: 'base64',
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

export async function run(input, { encoding, format }) {
  const bytes = encoding === 'hex' ? parseBytes(input, 16) : base64ToBytes(input)
  return showBytes(await decompress(bytes, 'deflate-raw'), format)
}

export const examples = [
  { input: '80jNycnXUSjPL8pJUVTwQOYBAA==', output: 'Hello, world! Hello, world!' },
  {
    input: 'f3 48 cd c9 c9 d7 51 28 cf 2f ca 49 51 54 f0 40 e6 01 00',
    options: { encoding: 'hex' },
    output: 'Hello, world! Hello, world!',
  },
  {
    input: '80jNycnXUSjPL8pJUVTwQOYBAA==',
    options: { format: 'hex' },
    output: '48 65 6c 6c 6f 2c 20 77 6f 72 6c 64 21 20 48 65 6c 6c 6f 2c 20 77 6f 72 6c 64 21',
  },
]

export const invalid = ['SGVsbG8=', 'not base64!']
