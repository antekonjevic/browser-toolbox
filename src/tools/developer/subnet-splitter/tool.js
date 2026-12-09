import { BITS, formatAddress, formatCount, formatNetwork, readNetwork } from '#lib/net/cidr.js'
import { ToolError } from '#toolkit/tool-error.js'

export const outputLabel = 'Subnets'

export const fields = [
  {
    id: 'network',
    type: 'text',
    label: 'Network to split',
    default: '',
    required: true,
    placeholder: '10.0.0.0/24',
  },
  {
    id: 'by',
    type: 'select',
    label: 'Split by',
    data: [
      { value: 'prefix', label: 'Prefix length of the subnets' },
      { value: 'count', label: 'Number of subnets' },
      { value: 'hosts', label: 'Hosts in each subnet' },
    ],
    default: 'prefix',
  },
  {
    id: 'prefix',
    type: 'number',
    label: 'New prefix length',
    default: 26,
    min: 0,
    max: 128,
    integer: true,
    show: ({ by }) => by === 'prefix',
  },
  {
    id: 'count',
    type: 'number',
    label: 'Subnets needed',
    default: 4,
    min: 1,
    integer: true,
    show: ({ by }) => by === 'count',
  },
  {
    id: 'hosts',
    type: 'number',
    label: 'Hosts needed in each',
    default: 50,
    min: 1,
    integer: true,
    show: ({ by }) => by === 'hosts',
  },
  { id: 'ranges', type: 'switch', label: 'Show the usable range of each subnet', default: true },
]

const LIMIT = 1024
// The smallest number of bits that can count to `value`.
const bitsFor = (value) => (BigInt(Math.ceil(value)) - 1n).toString(2).replace(/^0$/, '').length

export function build({ network, by, prefix, count, hosts, ranges }) {
  const parent = readNetwork(network)
  const bits = BITS[parent.version]
  // IPv4 sets two addresses of every subnet aside; IPv6 does not.
  const spare = parent.version === 4 ? 2 : 0
  const wanted = {
    prefix,
    count: parent.prefix + bitsFor(count),
    hosts: bits - bitsFor(hosts + spare),
  }[by]
  const parentName = formatNetwork(parent.version, parent.first, parent.prefix)
  if (wanted > bits) {
    throw new ToolError(
      by === 'count'
        ? `${parentName} is too small for ${formatCount(count)} subnets.`
        : `An IPv${parent.version} prefix goes up to /${bits}; this asks for /${wanted}.`,
    )
  }
  if (wanted < parent.prefix) {
    throw new ToolError(
      by === 'hosts'
        ? `${parentName} is too small for ${formatCount(hosts)} hosts in one subnet.`
        : `A /${wanted} is larger than ${parentName} itself. Choose /${parent.prefix} or longer.`,
    )
  }
  const total = 1n << BigInt(wanted - parent.prefix)
  if (total > BigInt(LIMIT)) {
    throw new ToolError(
      `That makes ${formatCount(total)} subnets; this page lists up to ${formatCount(LIMIT)}. Choose a shorter prefix.`,
    )
  }
  const size = 1n << BigInt(bits - wanted)
  const whole = spare === 0 || size <= 2n
  const rows = []
  for (let i = 0n; i < total; i++) {
    const first = parent.first + i * size
    const last = first + size - 1n
    const write = (value) => formatAddress(parent.version, value)
    const usable = whole ? size : size - 2n
    rows.push([
      formatNetwork(parent.version, first, wanted),
      `${write(whole ? first : first + 1n)} - ${write(whole ? last : last - 1n)}`,
      `${formatCount(usable)} ${usable === 1n ? 'host' : 'hosts'}`,
    ])
  }
  if (!ranges) return rows.map(([subnet]) => subnet).join('\n')
  const widths = [0, 1].map((column) => Math.max(...rows.map((row) => row[column].length)))
  return rows
    .map(([subnet, range, usable]) =>
      [subnet.padEnd(widths[0]), range.padEnd(widths[1]), usable].join('   '),
    )
    .join('\n')
}

export const examples = [
  {
    values: { network: '10.0.0.0/24', prefix: 26 },
    output:
      '10.0.0.0/26     10.0.0.1 - 10.0.0.62      62 hosts\n10.0.0.64/26    10.0.0.65 - 10.0.0.126    62 hosts\n10.0.0.128/26   10.0.0.129 - 10.0.0.190   62 hosts\n10.0.0.192/26   10.0.0.193 - 10.0.0.254   62 hosts',
  },
  {
    values: { network: '192.168.10.77/24', by: 'count', count: 5, ranges: false },
    output:
      '192.168.10.0/27\n192.168.10.32/27\n192.168.10.64/27\n192.168.10.96/27\n192.168.10.128/27\n192.168.10.160/27\n192.168.10.192/27\n192.168.10.224/27',
  },
  {
    values: { network: '172.16.0.0/22', by: 'hosts', hosts: 200 },
    output:
      '172.16.0.0/24   172.16.0.1 - 172.16.0.254   254 hosts\n172.16.1.0/24   172.16.1.1 - 172.16.1.254   254 hosts\n172.16.2.0/24   172.16.2.1 - 172.16.2.254   254 hosts\n172.16.3.0/24   172.16.3.1 - 172.16.3.254   254 hosts',
  },
  {
    values: { network: '2001:db8::/48', by: 'count', count: 4 },
    output:
      '2001:db8::/50          2001:db8:: - 2001:db8:0:3fff:ffff:ffff:ffff:ffff          302,231,454,903,657,293,676,544 hosts\n2001:db8:0:4000::/50   2001:db8:0:4000:: - 2001:db8:0:7fff:ffff:ffff:ffff:ffff   302,231,454,903,657,293,676,544 hosts\n2001:db8:0:8000::/50   2001:db8:0:8000:: - 2001:db8:0:bfff:ffff:ffff:ffff:ffff   302,231,454,903,657,293,676,544 hosts\n2001:db8:0:c000::/50   2001:db8:0:c000:: - 2001:db8:0:ffff:ffff:ffff:ffff:ffff   302,231,454,903,657,293,676,544 hosts',
  },
  {
    values: { network: '10.0.0.0/30', prefix: 31 },
    output:
      '10.0.0.0/31   10.0.0.0 - 10.0.0.1   2 hosts\n10.0.0.2/31   10.0.0.2 - 10.0.0.3   2 hosts',
  },
  {
    values: { network: '10.0.0.0/30', by: 'count', count: 1 },
    output: '10.0.0.0/30   10.0.0.1 - 10.0.0.2   2 hosts',
  },
  {
    values: { network: '2001:db8::/126', by: 'hosts', hosts: 1, ranges: false },
    output: '2001:db8::/128\n2001:db8::1/128\n2001:db8::2/128\n2001:db8::3/128',
  },
]

export const invalid = [
  { values: { network: '10.0.0.0/24', prefix: 16 } },
  { values: { network: '10.0.0.0/24', prefix: 40 } },
  { values: { network: '10.0.0.0/8', prefix: 24 } },
  { values: { network: '10.0.0.0/30', by: 'count', count: 9 } },
  { values: { network: '10.0.0.0/30', by: 'hosts', hosts: 5 } },
  { values: { network: 'ten' } },
]
