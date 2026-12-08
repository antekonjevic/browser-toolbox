import { BASE62, decodeBaseX } from '#lib/binary/basen.js'
import { showBytes } from '#lib/binary/bytes.js'

export const inputLabel = 'Base62'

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

export const run = (input, { format }) => showBytes(decodeBaseX(input, BASE62, 'Base62'), format)

export const examples = [
  { input: '1wJfrzvdbthTq5ANZB', output: 'Hello, world!' },
  { input: 'ZEFyvqtlTT1x', output: 'café ☕' },
  { input: '0JHlwfiq', output: '00 ff 10 20 30 40', options: { format: 'hex' } },
]

export const invalid = ['ab-c', 'a b']
