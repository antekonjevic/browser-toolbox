import { needAddress } from '#lib/net/cidr.js'
import { eachLine } from '#lib/text/lines.js'

export const inputLabel = 'IPv4 addresses'
export const outputLabel = 'Integers'

export const options = [
  {
    id: 'format',
    type: 'select',
    label: 'Write the number in',
    data: [
      { value: 'decimal', label: 'Decimal' },
      { value: 'hex', label: 'Hex' },
      { value: 'binary', label: 'Binary' },
    ],
    default: 'decimal',
  },
]

const WRITE = {
  decimal: (value) => value.toString(),
  hex: (value) => `0x${value.toString(16).padStart(8, '0')}`,
  binary: (value) => `0b${value.toString(2).padStart(32, '0')}`,
}

export const run = (input, { format }) =>
  eachLine(input, (line) => WRITE[format](needAddress(line, 4).value))

export const examples = [
  { input: '192.0.2.1', output: '3221225985' },
  { input: '0.0.0.0\n127.0.0.1\n\n255.255.255.255', output: '0\n2130706433\n\n4294967295' },
  { input: '10.0.0.1', options: { format: 'hex' }, output: '0x0a000001' },
  {
    input: '192.168.1.1',
    options: { format: 'binary' },
    output: '0b11000000101010000000000100000001',
  },
]

export const invalid = ['256.1.1.1', '2001:db8::1', '10.0.0.1\n10.0.1']
