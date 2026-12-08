import { convertLines } from '#lib/binary/radix.js'

export const inputLabel = 'Hex'
export const outputLabel = 'Octal'

export const run = (input) => convertLines(input, 16, 8)

export const examples = [
  { input: 'ff', output: '377' },
  { input: '1000', output: '10000' },
  { input: 'ff\n1000\n-2a\n10000000000000000', output: '377\n10000\n-52\n2000000000000000000000' },
]

export const invalid = ['xyz', '1.5']
