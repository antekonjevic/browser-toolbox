import { decodeBase32 } from '#lib/binary/basen.js'
import { showBytes } from '#lib/binary/bytes.js'

export const inputLabel = 'Base32'

export const options = [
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

export const run = (input, { format }) => showBytes(decodeBase32(input), format)

export const examples = [
  { input: 'JBSWY3DPFQQHO33SNRSCC===', output: 'Hello, world!' },
  { input: 'MNQWNQ5JEDRJRFI=', output: 'café ☕' },
  { input: 'AD7RAIBQIA======', output: '00 ff 10 20 30 40', options: { format: 'hex' } },
]

export const invalid = ['MZXW6Y', 'MZ1Q', 'MZ!W']
