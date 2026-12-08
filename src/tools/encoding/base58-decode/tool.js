import { BASE58, decodeBaseX } from '#lib/binary/basen.js'
import { showBytes } from '#lib/binary/bytes.js'

export const inputLabel = 'Base58'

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

export const run = (input, { format }) => showBytes(decodeBaseX(input, BASE58, 'Base58'), format)

export const examples = [
  { input: '72k1xXWG59wUsYv7h2', output: 'Hello, world!' },
  { input: '2GNQTrXRsY4dA', output: 'café ☕' },
  { input: '1Vn3TGyd', output: '00 ff 10 20 30 40', options: { format: 'hex' } },
]

export const invalid = ['0OIl', 'abc-']
