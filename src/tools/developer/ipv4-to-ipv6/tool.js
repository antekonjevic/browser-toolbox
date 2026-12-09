import { expandV6, formatAddress, needAddress } from '#lib/net/cidr.js'
import { eachLine } from '#lib/text/lines.js'

export const inputLabel = 'IPv4 addresses'
export const outputLabel = 'IPv6 addresses'

export const options = [
  {
    id: 'form',
    type: 'select',
    label: 'Write as',
    data: [
      { value: 'mapped', label: 'IPv4-mapped (::ffff:192.0.2.1)' },
      { value: 'hex', label: 'IPv4-mapped, in hex (::ffff:c000:201)' },
      { value: 'full', label: 'IPv4-mapped, in full' },
      { value: 'sixToFour', label: '6to4 prefix (2002:c000:201::)' },
      { value: 'nat64', label: 'NAT64 (64:ff9b::c000:201)' },
    ],
    default: 'mapped',
  },
]

const MAPPED = 0xffffn << 32n
const WRITE = {
  // RFC 5952 keeps the dotted form for an address that is known to hold an IPv4 one.
  mapped: (v4, text) => `::ffff:${text}`,
  hex: (v4) => formatAddress(6, MAPPED | v4),
  full: (v4) => expandV6(MAPPED | v4),
  // The 48-bit prefix a 6to4 site gets from its public IPv4 address (RFC 3056).
  sixToFour: (v4) => formatAddress(6, (0x2002n << 112n) | (v4 << 80n)),
  // The well-known prefix of RFC 6052.
  nat64: (v4) => formatAddress(6, (0x64ff9bn << 96n) | v4),
}

export const run = (input, { form }) =>
  eachLine(input, (line) => {
    const { value } = needAddress(line, 4)
    return WRITE[form](value, formatAddress(4, value))
  })

export const examples = [
  { input: '192.0.2.1', output: '::ffff:192.0.2.1' },
  {
    input: '192.0.2.1\n10.0.0.1',
    options: { form: 'hex' },
    output: '::ffff:c000:201\n::ffff:a00:1',
  },
  {
    input: '192.0.2.1',
    options: { form: 'full' },
    output: '0000:0000:0000:0000:0000:ffff:c000:0201',
  },
  { input: '192.0.2.1', options: { form: 'sixToFour' }, output: '2002:c000:201::' },
  { input: '192.0.2.1', options: { form: 'nat64' }, output: '64:ff9b::c000:201' },
]

export const invalid = ['192.0.2', '::1', '192.0.2.1\n192.0.2.256']
