import { convertLines } from '#lib/binary/radix.js'

export const inputLabel = 'Octal'
export const outputLabel = 'Binary'

export const run = (input) => convertLines(input, 8, 2)

export const examples = [
  { input: '377', output: '11111111' },
  { input: '10000', output: '1000000000000' },
  {
    input: '377\n10000\n-52\n2000000000000000000000',
    output:
      '11111111\n1000000000000\n-101010\n10000000000000000000000000000000000000000000000000000000000000000',
  },
]

export const invalid = ['89', '1.5']
