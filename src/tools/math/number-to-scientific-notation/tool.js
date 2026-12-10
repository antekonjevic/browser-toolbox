// Numbers in scientific notation, a number on each line.
import { readDecimal, toScientific } from '#lib/math/scientific.js'
import { eachLine } from '#lib/text/lines.js'

export const inputLabel = 'Numbers'
export const outputLabel = 'Scientific notation'

export const options = [
  {
    id: 'style',
    type: 'select',
    label: 'Written as',
    data: [
      { value: 'caret', label: '1.5 \u{d7} 10^7' },
      { value: 'raised', label: '1.5 \u{d7} 10\u{2077}' },
      { value: 'e', label: '1.5e7 (E notation)' },
    ],
    default: 'caret',
  },
  {
    id: 'significant',
    type: 'number',
    label: 'Significant digits (0: keep all)',
    default: 0,
    min: 0,
    max: 100,
    integer: true,
  },
  {
    id: 'engineering',
    type: 'switch',
    label: 'Engineering notation (powers in steps of 3)',
    default: false,
  },
]

export const run = (input, { style, significant, engineering }) =>
  eachLine(input, (line) => toScientific(readDecimal(line), { style, significant, engineering }))

export const examples = [
  { input: '123456', output: '1.23456 \u{d7} 10^5' },
  {
    input: '0.00012\n-299,792,458\n6022 \u{d7} 10^20\n1500\n1.50',
    output:
      '1.2 \u{d7} 10^-4\n-2.99792458 \u{d7} 10^8\n6.022 \u{d7} 10^23\n1.5 \u{d7} 10^3\n1.50 \u{d7} 10^0',
  },
  {
    input: '602214076000000000000000\n0.000000000066743',
    options: { style: 'raised', significant: 4 },
    output: '6.022 \u{d7} 10\u{b2}\u{b3}\n6.674 \u{d7} 10\u{207b}\u{b9}\u{b9}',
  },
  { input: '149597870700', options: { style: 'e', significant: 3 }, output: '1.50e11' },
  {
    input: '47000\n0.0000022',
    options: { engineering: true },
    output: '47 \u{d7} 10^3\n2.2 \u{d7} 10^-6',
  },
  { input: '0', output: '0' },
]

export const invalid = ['abc', '1.2.3', '12\ntwelve', '1e1000000', '1,5', '12,50']
