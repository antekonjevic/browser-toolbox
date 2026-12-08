import { decodeUtf8, parseBytes } from '#lib/binary/bytes.js'

export const inputLabel = 'Binary'
export const outputLabel = 'Text'

export const run = (input) => decodeUtf8(parseBytes(input, 2))

export const examples = [
  { input: '01001000 01100101 01101100 01101100 01101111', output: 'Hello' },
  { input: '01001000 01101001 00100000 11110000 10011111 10010001 10001101', output: 'Hi 👍' },
  { input: '0110001101100001011001101100001110101001', output: 'café' },
]

export const invalid = ['0102', '0100100', '11111111']
