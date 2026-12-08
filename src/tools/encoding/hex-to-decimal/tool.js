import { convertLines } from '#lib/binary/radix.js'

export const inputLabel = 'Hex'
export const outputLabel = 'Decimal'

export const run = (input) => convertLines(input, 16, 10)

export const examples = [
  { input: 'ff', output: '255' },
  { input: '1000', output: '4096' },
  { input: 'ff\n1000\n-2a\n10000000000000000', output: '255\n4096\n-42\n18446744073709551616' },
]

export const invalid = ['xyz', '1.5']
