import { formatV4, needAddress, readNetwork } from '#lib/net/cidr.js'
import { eachLine } from '#lib/text/lines.js'
import { ToolError } from '#toolkit/tool-error.js'

export const inputLabel = 'IPv6 addresses'
export const outputLabel = 'IPv4 addresses'

export const options = [
  { id: 'kind', type: 'switch', label: 'Say what kind of address it was', default: false },
]

const LOW = 0xffffffffn
// The kinds of IPv6 address that carry an IPv4 address, and where it sits.
const CARRIERS = [
  ['::ffff:0:0/96', 'IPv4-mapped', (value) => value & LOW],
  ['64:ff9b::/96', 'NAT64', (value) => value & LOW],
  ['2002::/16', '6to4', (value) => (value >> 80n) & LOW],
].map(([network, name, read]) => ({ ...readNetwork(network), name, read }))

function embedded(line) {
  const { value } = needAddress(line, 6)
  const carrier = CARRIERS.find(({ first, last }) => value >= first && value <= last)
  if (carrier) return { name: carrier.name, v4: carrier.read(value) }
  // ::192.0.2.1, the "IPv4-compatible" form that came before the mapped one.
  if (value > 1n && value <= LOW) return { name: 'IPv4-compatible', v4: value }
  throw new ToolError(
    `${line} holds no IPv4 address. Only IPv4-mapped (::ffff:…), 6to4 (2002:…) and NAT64 (64:ff9b::…) addresses do.`,
  )
}

export const run = (input, { kind }) =>
  eachLine(input, (line) => {
    const { name, v4 } = embedded(line)
    return kind ? `${formatV4(v4)} (${name})` : formatV4(v4)
  })

export const examples = [
  { input: '::ffff:192.0.2.1', output: '192.0.2.1' },
  { input: '::ffff:c000:201\n0:0:0:0:0:ffff:0a00:0001', output: '192.0.2.1\n10.0.0.1' },
  {
    input: '2002:c000:201::\n64:ff9b::c000:201\n::192.0.2.1\n::ffff:10.0.0.1',
    options: { kind: true },
    output:
      '192.0.2.1 (6to4)\n192.0.2.1 (NAT64)\n192.0.2.1 (IPv4-compatible)\n10.0.0.1 (IPv4-mapped)',
  },
]

export const invalid = ['2001:db8::1', '::1', '192.0.2.1', '::ffff:192.0.2.1\nfe80::1']
