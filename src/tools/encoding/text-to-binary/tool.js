import { formatBytes, utf8 } from '#lib/binary/bytes.js'

export const inputLabel = 'Text'
export const outputLabel = 'Binary'

export const options = [
  {
    id: 'separator',
    type: 'segmented',
    label: 'Between bytes',
    data: [
      { value: ' ', label: 'Space' },
      { value: '', label: 'Nothing' },
    ],
    default: ' ',
  },
]

export const run = (input, { separator }) => formatBytes(utf8(input), 2, { separator })

export const examples = [
  { input: 'Hello', output: '01001000 01100101 01101100 01101100 01101111' },
  { input: 'Hi 👍', output: '01001000 01101001 00100000 11110000 10011111 10010001 10001101' },
  { input: 'café', options: { separator: '' }, output: '0110001101100001011001101100001110101001' },
]
