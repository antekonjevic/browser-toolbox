import { decodeUtf8, parseBytes } from '#lib/binary/bytes.js'

export const inputLabel = 'UTF-8 bytes'
export const outputLabel = 'Text'

export const options = [
  {
    id: 'base',
    type: 'segmented',
    label: 'Bytes are written in',
    data: [
      { value: '16', label: 'Hex' },
      { value: '10', label: 'Decimal' },
    ],
    default: '16',
  },
]

export const run = (input, { base }) => decodeUtf8(parseBytes(input, Number(base)))

export const examples = [
  { input: '61 c3 a9 e2 82 ac', output: 'aé€' },
  { input: '\\x61\\xc3\\xa9', output: 'aé' },
  { input: '%F0%9F%91%8D', output: '👍' },
  { input: '97 195 169', options: { base: '10' }, output: 'aé' },
]

export const invalid = ['c3', 'zz', { input: '300', options: { base: '10' } }]
