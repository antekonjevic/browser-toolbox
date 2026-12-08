import { formatBytes, utf8 } from '#lib/binary/bytes.js'

export const inputLabel = 'Text'
export const outputLabel = 'Hex'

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
  { id: 'uppercase', type: 'switch', label: 'Uppercase letters', default: false },
]

export const run = (input, { separator, uppercase }) =>
  formatBytes(utf8(input), 16, { separator, uppercase })

export const examples = [
  { input: 'Hello', output: '48 65 6c 6c 6f' },
  { input: 'Hi 👍', output: '48 69 20 f0 9f 91 8d' },
  { input: 'café', options: { separator: '' }, output: '636166c3a9' },
  { input: 'Hi!', options: { uppercase: true }, output: '48 69 21' },
]
