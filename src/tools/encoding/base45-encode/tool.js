import { encodeBase45 } from '#lib/binary/basen.js'
import { readBytes } from '#lib/binary/bytes.js'

export const outputLabel = 'Base45'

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
]

export const run = (input, { format }) => encodeBase45(readBytes(input, format))

export const examples = [
  { input: 'Hello, world!', output: '%69 VDK2EV4404ESVDX0' },
  { input: 'café ☕', output: 'GPCR:C6HL3TSE3' },
  { input: '00 ff 10 20 30 40', options: { format: 'hex' }, output: 'U50X12M46' },
]
