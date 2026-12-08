import { convertLines } from '#lib/binary/radix.js'

export const inputLabel = 'Decimal'
export const outputLabel = 'Binary'

export const run = (input) => convertLines(input, 10, 2)

export const examples = [
  { input: '255', output: '11111111' },
  { input: '4096', output: '1000000000000' },
  {
    input: '255\n4096\n-42\n18446744073709551616',
    output:
      '11111111\n1000000000000\n-101010\n10000000000000000000000000000000000000000000000000000000000000000',
  },
]

export const invalid = ['12ab', '1.5']
