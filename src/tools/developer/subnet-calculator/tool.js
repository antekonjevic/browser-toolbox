import {
  BITS,
  addressKind,
  expandV6,
  formatAddress,
  formatCount,
  formatNetwork,
  formatV4,
  readNetwork,
} from '#lib/net/cidr.js'

export const fields = [
  {
    id: 'network',
    type: 'text',
    label: 'Address and prefix',
    default: '',
    required: true,
    wide: true,
    placeholder: '192.168.1.10/24',
    description: 'IPv4 or IPv6, as 192.168.1.10/24, 192.168.1.10 255.255.255.0 or 2001:db8::/48',
  },
]

export const outputs = [
  { id: 'network', label: 'Network' },
  { id: 'mask', label: 'Subnet mask' },
  { id: 'wildcard', label: 'Wildcard mask' },
  { id: 'broadcast', label: 'Broadcast address' },
  { id: 'first', label: 'First usable address' },
  { id: 'last', label: 'Last usable address' },
  { id: 'hosts', label: 'Usable addresses' },
  { id: 'total', label: 'Addresses in total' },
  { id: 'kind', label: 'Kind of address', wide: true },
]

export const outputLabel = 'Written out'

const binary = (value) =>
  value
    .toString(2)
    .padStart(32, '0')
    .replace(/(.{8})(?=.)/g, '$1.')

export function build({ network }) {
  const { version, address, prefix, mask, first, last, size } = readNetwork(network)
  const common = {
    network: formatNetwork(version, first, prefix),
    total: formatCount(size),
    kind: addressKind(version, address),
  }
  if (version === 6) {
    return {
      ...common,
      mask: null,
      wildcard: null,
      broadcast: null,
      first: formatAddress(6, first),
      last: formatAddress(6, last),
      hosts: formatCount(size),
      text: [
        `Address  ${expandV6(address)}`,
        `First    ${expandV6(first)}`,
        `Last     ${expandV6(last)}`,
      ].join('\n'),
    }
  }
  // A /31 joins two routers and a /32 is one host: neither sets addresses aside (RFC 3021).
  const whole = prefix >= BITS[4] - 1
  return {
    ...common,
    mask: formatV4(mask),
    wildcard: formatV4(mask ^ 0xffffffffn),
    broadcast: whole ? null : formatV4(last),
    first: formatV4(whole ? first : first + 1n),
    last: formatV4(whole ? last : last - 1n),
    hosts: formatCount(whole ? size : size - 2n),
    text: [
      `Address  ${binary(address)}`,
      `Mask     ${binary(mask)}`,
      `Network  ${binary(first)}`,
    ].join('\n'),
  }
}

export const examples = [
  {
    values: { network: '192.168.1.10/24' },
    output: {
      network: '192.168.1.0/24',
      total: '256',
      kind: 'Private network (192.168.0.0/16)',
      mask: '255.255.255.0',
      wildcard: '0.0.0.255',
      broadcast: '192.168.1.255',
      first: '192.168.1.1',
      last: '192.168.1.254',
      hosts: '254',
      text: 'Address  11000000.10101000.00000001.00001010\nMask     11111111.11111111.11111111.00000000\nNetwork  11000000.10101000.00000001.00000000',
    },
  },
  {
    values: { network: '10.20.30.40 255.255.240.0' },
    output: {
      network: '10.20.16.0/20',
      total: '4,096',
      kind: 'Private network (10.0.0.0/8)',
      mask: '255.255.240.0',
      wildcard: '0.0.15.255',
      broadcast: '10.20.31.255',
      first: '10.20.16.1',
      last: '10.20.31.254',
      hosts: '4,094',
      text: 'Address  00001010.00010100.00011110.00101000\nMask     11111111.11111111.11110000.00000000\nNetwork  00001010.00010100.00010000.00000000',
    },
  },
  {
    values: { network: '2001:db8:abcd:12::1/64' },
    output: {
      network: '2001:db8:abcd:12::/64',
      total: '18,446,744,073,709,551,616',
      kind: 'Documentation (2001:db8::/32)',
      mask: null,
      wildcard: null,
      broadcast: null,
      first: '2001:db8:abcd:12::',
      last: '2001:db8:abcd:12:ffff:ffff:ffff:ffff',
      hosts: '18,446,744,073,709,551,616',
      text: 'Address  2001:0db8:abcd:0012:0000:0000:0000:0001\nFirst    2001:0db8:abcd:0012:0000:0000:0000:0000\nLast     2001:0db8:abcd:0012:ffff:ffff:ffff:ffff',
    },
  },
  {
    values: { network: '203.0.113.6/31' },
    output: {
      network: '203.0.113.6/31',
      total: '2',
      kind: 'Documentation (203.0.113.0/24)',
      mask: '255.255.255.254',
      wildcard: '0.0.0.1',
      broadcast: null,
      first: '203.0.113.6',
      last: '203.0.113.7',
      hosts: '2',
      text: 'Address  11001011.00000000.01110001.00000110\nMask     11111111.11111111.11111111.11111110\nNetwork  11001011.00000000.01110001.00000110',
    },
  },
  {
    values: { network: '8.8.8.8' },
    includes: { network: '8.8.8.8/32', hosts: '1', kind: 'Public' },
  },
  { values: { network: '0.0.0.0/0' }, includes: { total: '4,294,967,296', mask: '0.0.0.0' } },
]

export const invalid = [
  { values: { network: '192.168.1.10/33' } },
  { values: { network: '192.168.1.10 255.0.255.0' } },
  { values: { network: '2001:db8::/129' } },
  { values: { network: '2001:db8:: 255.255.255.0' } },
  { values: { network: 'office network' } },
  { values: { network: 'office' } },
]
