import { codePoints } from '#lib/binary/bytes.js'

export const inputLabel = 'Text'
export const outputLabel = 'Codes'

export const options = [
  {
    id: 'separator',
    type: 'segmented',
    label: 'Between codes',
    data: [
      { value: ' ', label: 'Space' },
      { value: ', ', label: 'Comma' },
      { value: '\n', label: 'New line' },
    ],
    default: ' ',
  },
]

export const run = (input, { separator }) => codePoints(input).join(separator)

export const examples = [
  { input: 'Hello', output: '72 101 108 108 111' },
  { input: 'A-Z', options: { separator: ', ' }, output: '65, 45, 90' },
  { input: 'Hi 👍', output: '72 105 32 128077' },
]
