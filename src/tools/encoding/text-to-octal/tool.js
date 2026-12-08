import { formatBytes, utf8 } from '#lib/binary/bytes.js'

export const inputLabel = 'Text'
export const outputLabel = 'Octal'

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

export const run = (input, { separator }) => formatBytes(utf8(input), 8, { separator })

export const examples = [
  { input: 'Hello', output: '110 145 154 154 157' },
  { input: 'Hi 👍', output: '110 151 040 360 237 221 215' },
  { input: 'café', options: { separator: '' }, output: '143141146303251' },
]
