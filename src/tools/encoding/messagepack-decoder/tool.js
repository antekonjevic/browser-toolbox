import { readEncoded, toJson } from '#lib/serialization/binary-json.js'
import { decodeMsgpack } from '#lib/serialization/msgpack.js'

export const inputLabel = 'MessagePack bytes'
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

export const run = (input, { encoding }) => toJson(decodeMsgpack(readEncoded(input, encoding)))

export const examples = [
  {
    input: '83 a4 6e 61 6d 65 a3 41 64 61 a3 61 67 65 24 a4 74 61 67 73 92 a1 78 a1 79',
    output: '{\n  "name": "Ada",\n  "age": 36,\n  "tags": [\n    "x",\n    "y"\n  ]\n}',
  },
  {
    input: 'g6RuYW1lo0FkYaNhZ2UkpHRhZ3OSoXiheQ==',
    options: { encoding: 'base64' },
    output: '{\n  "name": "Ada",\n  "age": 36,\n  "tags": [\n    "x",\n    "y"\n  ]\n}',
  },
]

export const invalid = ['c1', 'cd 01', 'zz']
