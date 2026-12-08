import { convertLines } from '#lib/binary/radix.js'

export const inputLabel = 'Hex'
export const outputLabel = 'Binary'

export const run = (input) => convertLines(input, 16, 2)

export const examples = [
  { input: 'ff', output: '11111111' },
  { input: '1000', output: '1000000000000' },
  {
    input: 'ff\n1000\n-2a\n10000000000000000',
    output:
      '11111111\n1000000000000\n-101010\n10000000000000000000000000000000000000000000000000000000000000000',
  },
]

export const invalid = ['xyz', '1.5']
