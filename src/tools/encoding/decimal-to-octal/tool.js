import { convertLines } from '#lib/binary/radix.js'

export const inputLabel = 'Decimal'
export const outputLabel = 'Octal'

export const run = (input) => convertLines(input, 10, 8)

export const examples = [
  { input: '255', output: '377' },
  { input: '4096', output: '10000' },
  {
    input: '255\n4096\n-42\n18446744073709551616',
    output: '377\n10000\n-52\n2000000000000000000000',
  },
]

export const invalid = ['12ab', '1.5']
