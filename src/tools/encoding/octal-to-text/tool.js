import { decodeUtf8, parseBytes } from '#lib/binary/bytes.js'

export const inputLabel = 'Octal'
export const outputLabel = 'Text'

export const run = (input) => decodeUtf8(parseBytes(input, 8))

export const examples = [
  { input: '110 145 154 154 157', output: 'Hello' },
  { input: '110 151 040 360 237 221 215', output: 'Hi 👍' },
  { input: '143141146303251', output: 'café' },
]

export const invalid = ['8', '777', '377']
