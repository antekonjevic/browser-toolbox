import { needAddress } from '#lib/net/cidr.js'
import { eachLine } from '#lib/text/lines.js'

export const inputLabel = 'IPv6 addresses'
export const outputLabel = 'Integers'

export const options = [
  {
    id: 'format',
    type: 'segmented',
    label: 'Write the number in',
    data: [
      { value: 'decimal', label: 'Decimal' },
      { value: 'hex', label: 'Hex' },
    ],
    default: 'decimal',
  },
]

const WRITE = {
  decimal: (value) => value.toString(),
  hex: (value) => `0x${value.toString(16).padStart(32, '0')}`,
}

export const run = (input, { format }) =>
  eachLine(input, (line) => WRITE[format](needAddress(line, 6).value))

export const examples = [
  { input: '2001:db8::1', output: '42540766411282592856903984951653826561' },
  {
    input: '::\n::1\n\nffff:ffff:ffff:ffff:ffff:ffff:ffff:ffff',
    output: '0\n1\n\n340282366920938463463374607431768211455',
  },
  {
    input: '2001:db8::ff00:42:8329',
    options: { format: 'hex' },
    output: '0x20010db8000000000000ff0000428329',
  },
]

export const invalid = ['192.0.2.1', '2001:db8::1::2', '2001:db8:::1', '::1\n::g']
