import { convertLines } from '#lib/binary/radix.js'

export const inputLabel = 'Binary'
export const outputLabel = 'Hex'

export const options = [
  { id: 'uppercase', type: 'switch', label: 'Uppercase letters', default: false },
]

export const run = (input, { uppercase }) => convertLines(input, 2, 16, { uppercase })

export const examples = [
  { input: '11111111', output: 'ff' },
  { input: '1000000000000', output: '1000' },
  {
    input:
      '11111111\n1000000000000\n-101010\n10000000000000000000000000000000000000000000000000000000000000000',
    output: 'ff\n1000\n-2a\n10000000000000000',
  },
  { input: '1011111011101111', options: { uppercase: true }, output: 'BEEF' },
]

export const invalid = ['102', '1.5']
