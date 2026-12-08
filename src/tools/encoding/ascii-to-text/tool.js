import { fromCodePoints } from '#lib/binary/bytes.js'

export const inputLabel = 'Codes'
export const outputLabel = 'Text'

export const run = (input) => fromCodePoints(input)

export const examples = [
  { input: '72 101 108 108 111', output: 'Hello' },
  { input: '65, 45, 90', output: 'A-Z' },
  { input: '72 105 32 128077', output: 'Hi 👍' },
]

export const invalid = ['72 x', '1114112', '-1']
