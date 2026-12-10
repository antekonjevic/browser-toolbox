import { decodeUtf8, parseBytes } from '#lib/binary/bytes.js'

export const inputLabel = 'Decimal'
export const outputLabel = 'Text'

export const run = (input) => decodeUtf8(parseBytes(input, 10))

export const examples = [
  { input: '72 101 108 108 111', output: 'Hello' },
  { input: '72 105 32 240 159 145 141', output: 'Hi 👍' },
  { input: '99, 97, 102, 195, 169', output: 'café' },
]

export const invalid = ['72 x', '256', '255']
