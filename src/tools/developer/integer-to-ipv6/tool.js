import { expandV6, formatAddress, readNumber } from '#lib/net/cidr.js'
import { eachLine } from '#lib/text/lines.js'

export const inputLabel = 'Integers'
export const outputLabel = 'IPv6 addresses'

export const options = [
  {
    id: 'form',
    type: 'segmented',
    label: 'Write the address',
    data: [
      { value: 'short', label: 'Short' },
      { value: 'full', label: 'In full' },
    ],
    default: 'short',
  },
]

export const run = (input, { form }) =>
  eachLine(input, (line) => {
    const value = readNumber(line, 6)
    return form === 'full' ? expandV6(value) : formatAddress(6, value)
  })

export const examples = [
  { input: '42540766411282592856903984951653826561', output: '2001:db8::1' },
  {
    input: '0\n1\n\n340282366920938463463374607431768211455',
    output: '::\n::1\n\nffff:ffff:ffff:ffff:ffff:ffff:ffff:ffff',
  },
  {
    input: '0x20010db8000000000000ff0000428329',
    options: { form: 'full' },
    output: '2001:0db8:0000:0000:0000:ff00:0042:8329',
  },
]

export const invalid = ['340282366920938463463374607431768211456', '2001:db8::1', '1\n1.5']
