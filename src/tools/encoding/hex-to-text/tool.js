import { decodeUtf8, parseBytes } from '#lib/binary/bytes.js'

export const inputLabel = 'Hex'
export const outputLabel = 'Text'

export const run = (input) => decodeUtf8(parseBytes(input, 16))

export const examples = [
  { input: '48 65 6c 6c 6f', output: 'Hello' },
  { input: '48 69 20 f0 9f 91 8d', output: 'Hi 👍' },
  { input: '636166c3a9', output: 'café' },
]

export const invalid = ['zz', '486', 'ff']
