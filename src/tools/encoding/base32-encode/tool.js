import { encodeBase32 } from '#lib/binary/basen.js'
import { readBytes } from '#lib/binary/bytes.js'

export const outputLabel = 'Base32'

export const options = [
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
  { id: 'padding', type: 'switch', label: 'Padding (=)', default: true },
]

export const run = (input, { format, padding }) =>
  encodeBase32(readBytes(input, format), { padding })

export const examples = [
  { input: 'Hello, world!', output: 'JBSWY3DPFQQHO33SNRSCC===' },
  { input: 'café ☕', output: 'MNQWNQ5JEDRJRFI=' },
  { input: '00 ff 10 20 30 40', options: { format: 'hex' }, output: 'AD7RAIBQIA======' },
]
