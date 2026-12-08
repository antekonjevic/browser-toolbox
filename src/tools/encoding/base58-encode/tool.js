import { BASE58, encodeBaseX } from '#lib/binary/basen.js'
import { readBytes } from '#lib/binary/bytes.js'

export const outputLabel = 'Base58'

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

export const run = (input, { format }) => encodeBaseX(readBytes(input, format), BASE58)

export const examples = [
  { input: 'Hello, world!', output: '72k1xXWG59wUsYv7h2' },
  { input: 'café ☕', output: '2GNQTrXRsY4dA' },
  { input: '00 ff 10 20 30 40', options: { format: 'hex' }, output: '1Vn3TGyd' },
]
