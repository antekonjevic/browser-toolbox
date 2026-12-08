import { base64ToBytes } from '#lib/binary/base64.js'
import { parseBytes, showBytes } from '#lib/binary/bytes.js'
import { decompress } from '#lib/binary/compression.js'

export const inputLabel = 'Gzip data'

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
  return showBytes(await decompress(bytes, 'gzip'), format)
}

export const examples = [
  {
    input: 'H4sIAAAAAAAAE/NIzcnJ11Eozy/KSVFU8EDmAQCMQ58RGwAAAA==',
    output: 'Hello, world! Hello, world!',
  },
  {
    input:
      '1f 8b 08 00 00 00 00 00 00 13 f3 48 cd c9 c9 d7 51 28 cf 2f ca 49 51 54 f0 40 e6 01 00 8c 43 9f 11 1b 00 00 00',
    options: { encoding: 'hex' },
    output: 'Hello, world! Hello, world!',
  },
  {
    input: 'H4sIAAAAAAAAE/NIzcnJ11Eozy/KSVFU8EDmAQCMQ58RGwAAAA==',
    options: { format: 'hex' },
    output: '48 65 6c 6c 6f 2c 20 77 6f 72 6c 64 21 20 48 65 6c 6c 6f 2c 20 77 6f 72 6c 64 21',
  },
]

export const invalid = ['SGVsbG8=', 'not base64!']
