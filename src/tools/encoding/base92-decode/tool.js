import { decodeBase92 } from '#lib/binary/basen.js'
import { showBytes } from '#lib/binary/bytes.js'

export const inputLabel = 'Base92'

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

export const run = (input, { format }) => showBytes(decodeBase92(input), format)

export const examples = [
  { input: ';K_$aOVi$ZqDXS-Z', output: 'Hello, world!' },
  { input: "Dy1i'/Tk0Y0i", output: 'café ☕' },
  { input: '!ArMO;-9', output: '00 ff 10 20 30 40', options: { format: 'hex' } },
]

export const invalid = ['}}', 'ab c']
