// Numbers in scientific notation written out in full, a number on each line.
import { readDecimal, toPlain } from '#lib/math/scientific.js'
import { eachLine } from '#lib/text/lines.js'

export const inputLabel = 'Scientific notation'
export const outputLabel = 'Numbers'

export const options = [
  { id: 'separators', type: 'switch', label: 'Commas between thousands', default: false },
]

export const run = (input, { separators }) =>
  eachLine(input, (line) => toPlain(readDecimal(line), { separators }))

export const examples = [
  { input: '1.23456 \u{d7} 10^5', output: '123456' },
  {
    input: '1.2e-4\n-2.99792458E8\n6.022 x 10^23\n1.5 \u{d7} 10\u{b3}\n10^-3',
    output: '0.00012\n-299792458\n602200000000000000000000\n1500\n0.001',
  },
  {
    input: '6.022e23\n1.2345678e3',
    options: { separators: true },
    output: '602,200,000,000,000,000,000,000\n1,234.5678',
  },
  { input: '1.50e-3', output: '0.00150' },
]

export const invalid = ['abc', '1.5 \u{d7} 11^7', '1e', '3e5\nthree', '1e1000000', '1,5e3']
