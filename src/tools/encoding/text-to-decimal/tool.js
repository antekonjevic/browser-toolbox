import { formatBytes, utf8 } from '#lib/binary/bytes.js'

export const inputLabel = 'Text'
export const outputLabel = 'Decimal'

export const options = [
  {
    id: 'separator',
    type: 'segmented',
    label: 'Between bytes',
    data: [
      { value: ' ', label: 'Space' },
      { value: ', ', label: 'Comma' },
      { value: '\n', label: 'New line' },
    ],
    default: ' ',
  },
]

export const run = (input, { separator }) => formatBytes(utf8(input), 10, { separator })

export const examples = [
  { input: 'Hello', output: '72 101 108 108 111' },
  { input: 'Hi 👍', output: '72 105 32 240 159 145 141' },
  { input: 'café', options: { separator: ', ' }, output: '99, 97, 102, 195, 169' },
]
