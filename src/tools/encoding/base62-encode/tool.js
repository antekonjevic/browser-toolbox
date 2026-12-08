import { BASE62, encodeBaseX } from '#lib/binary/basen.js'
import { readBytes } from '#lib/binary/bytes.js'

export const outputLabel = 'Base62'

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

export const run = (input, { format }) => encodeBaseX(readBytes(input, format), BASE62)

export const examples = [
  { input: 'Hello, world!', output: '1wJfrzvdbthTq5ANZB' },
  { input: 'café ☕', output: 'ZEFyvqtlTT1x' },
  { input: '00 ff 10 20 30 40', options: { format: 'hex' }, output: '0JHlwfiq' },
]
