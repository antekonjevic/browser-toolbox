import { convertLines } from '#lib/binary/radix.js'

export const inputLabel = 'Binary'
export const outputLabel = 'Octal'

export const run = (input) => convertLines(input, 2, 8)

export const examples = [
  { input: '11111111', output: '377' },
  { input: '1000000000000', output: '10000' },
  {
    input:
      '11111111\n1000000000000\n-101010\n10000000000000000000000000000000000000000000000000000000000000000',
    output: '377\n10000\n-52\n2000000000000000000000',
  },
]

export const invalid = ['102', '1.5']
