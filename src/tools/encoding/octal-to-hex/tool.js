import { convertLines } from '#lib/binary/radix.js'

export const inputLabel = 'Octal'
export const outputLabel = 'Hex'

export const options = [
  { id: 'uppercase', type: 'switch', label: 'Uppercase letters', default: false },
]

export const run = (input, { uppercase }) => convertLines(input, 8, 16, { uppercase })

export const examples = [
  { input: '377', output: 'ff' },
  { input: '10000', output: '1000' },
  { input: '377\n10000\n-52\n2000000000000000000000', output: 'ff\n1000\n-2a\n10000000000000000' },
  { input: '137357', options: { uppercase: true }, output: 'BEEF' },
]

export const invalid = ['89', '1.5']
