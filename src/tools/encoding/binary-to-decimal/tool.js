import { convertLines } from '#lib/binary/radix.js'

export const inputLabel = 'Binary'
export const outputLabel = 'Decimal'

export const run = (input) => convertLines(input, 2, 10)

export const examples = [
  { input: '11111111', output: '255' },
  { input: '1000000000000', output: '4096' },
  {
    input:
      '11111111\n1000000000000\n-101010\n10000000000000000000000000000000000000000000000000000000000000000',
    output: '255\n4096\n-42\n18446744073709551616',
  },
]

export const invalid = ['102', '1.5']
