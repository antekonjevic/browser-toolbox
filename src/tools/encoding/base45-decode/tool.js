import { decodeBase45 } from '#lib/binary/basen.js'
import { showBytes } from '#lib/binary/bytes.js'

export const inputLabel = 'Base45'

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

export const run = (input, { format }) => showBytes(decodeBase45(input), format)

export const examples = [
  { input: '%69 VDK2EV4404ESVDX0', output: 'Hello, world!' },
  { input: 'GPCR:C6HL3TSE3', output: 'café ☕' },
  { input: 'U50X12M46', output: '00 ff 10 20 30 40', options: { format: 'hex' } },
]

export const invalid = ['GGW', 'ZZZ', 'A']
