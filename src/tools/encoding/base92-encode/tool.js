import { encodeBase92 } from '#lib/binary/basen.js'
import { readBytes } from '#lib/binary/bytes.js'

export const outputLabel = 'Base92'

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

export const run = (input, { format }) => encodeBase92(readBytes(input, format))

export const examples = [
  { input: 'Hello, world!', output: ';K_$aOVi$ZqDXS-Z' },
  { input: 'café ☕', output: "Dy1i'/Tk0Y0i" },
  { input: '00 ff 10 20 30 40', options: { format: 'hex' }, output: '!ArMO;-9' },
]
