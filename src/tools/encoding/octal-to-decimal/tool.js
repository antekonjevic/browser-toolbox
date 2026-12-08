import { convertLines } from '#lib/binary/radix.js'

export const inputLabel = 'Octal'
export const outputLabel = 'Decimal'

export const run = (input) => convertLines(input, 8, 10)

export const examples = [
  { input: '377', output: '255' },
  { input: '10000', output: '4096' },
  {
    input: '377\n10000\n-52\n2000000000000000000000',
    output: '255\n4096\n-42\n18446744073709551616',
  },
]

export const invalid = ['89', '1.5']
