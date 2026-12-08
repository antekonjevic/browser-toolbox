import { convertLines } from '#lib/binary/radix.js'

export const inputLabel = 'Decimal'
export const outputLabel = 'Hex'

export const options = [
  { id: 'uppercase', type: 'switch', label: 'Uppercase letters', default: false },
]

export const run = (input, { uppercase }) => convertLines(input, 10, 16, { uppercase })

export const examples = [
  { input: '255', output: 'ff' },
  { input: '4096', output: '1000' },
  { input: '255\n4096\n-42\n18446744073709551616', output: 'ff\n1000\n-2a\n10000000000000000' },
  { input: '48879', options: { uppercase: true }, output: 'BEEF' },
]

export const invalid = ['12ab', '1.5']
