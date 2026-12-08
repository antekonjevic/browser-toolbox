import { readEncoded, toJson } from '#lib/serialization/binary-json.js'
import { decodeBson } from '#lib/serialization/bson.js'

export const inputLabel = 'BSON bytes'
export const outputLabel = 'JSON'

export const options = [
  {
    id: 'encoding',
    type: 'segmented',
    label: 'Input is',
    data: [
      { value: 'hex', label: 'Hex' },
      { value: 'base64', label: 'Base64' },
    ],
    default: 'hex',
  },
]

export const run = (input, { encoding }) => toJson(decodeBson(readEncoded(input, encoding)))

export const examples = [
  {
    input: '16 00 00 00 02 68 65 6c 6c 6f 00 06 00 00 00 77 6f 72 6c 64 00 00',
    output: '{\n  "hello": "world"\n}',
  },
  {
    input: 'FgAAAAJoZWxsbwAGAAAAd29ybGQAAA==',
    options: { encoding: 'base64' },
    output: '{\n  "hello": "world"\n}',
  },
]

export const invalid = ['06 00 00 00 00 00', '05 00 00', 'zz']
