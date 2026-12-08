import { readEncoded, toJson } from '#lib/serialization/binary-json.js'
import { decodeCbor } from '#lib/serialization/cbor.js'

export const inputLabel = 'CBOR bytes'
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

export const run = (input, { encoding }) => toJson(decodeCbor(readEncoded(input, encoding)))

export const examples = [
  {
    input: 'a3 64 6e 61 6d 65 63 41 64 61 63 61 67 65 18 24 64 74 61 67 73 82 61 78 61 79',
    output: '{\n  "name": "Ada",\n  "age": 36,\n  "tags": [\n    "x",\n    "y"\n  ]\n}',
  },
  {
    input: 'o2RuYW1lY0FkYWNhZ2UYJGR0YWdzgmF4YXk=',
    options: { encoding: 'base64' },
    output: '{\n  "name": "Ada",\n  "age": 36,\n  "tags": [\n    "x",\n    "y"\n  ]\n}',
  },
]

export const invalid = ['ff', '19', 'zz']
