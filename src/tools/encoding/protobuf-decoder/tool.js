import { readEncoded, toJson } from '#lib/serialization/binary-json.js'
import { decodeProtobuf } from '#lib/serialization/protobuf.js'

export const inputLabel = 'Protobuf bytes'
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

export const run = (input, { encoding }) => toJson(decodeProtobuf(readEncoded(input, encoding)))

export const examples = [
  {
    input: '08 96 01 12 07 74 65 73 74 69 6e 67 1a 03 08 96 01',
    output: '{\n  "1": 150,\n  "2": "testing",\n  "3": {\n    "1": 150\n  }\n}',
  },
  {
    input: 'CJYBEgd0ZXN0aW5nGgMIlgE=',
    options: { encoding: 'base64' },
    output: '{\n  "1": 150,\n  "2": "testing",\n  "3": {\n    "1": 150\n  }\n}',
  },
]

export const invalid = ['0b', '08', 'zz']
