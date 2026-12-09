export default {
  slug: 'ipv4-to-ipv6',
  title: 'IPv4 to IPv6',
  description:
    'Write IPv4 addresses as IPv6: IPv4-mapped (::ffff:192.0.2.1), in hex, in full, as a 6to4 prefix or as a NAT64 address.',
  kind: 'transform',
  keywords: [
    'ipv4 mapped ipv6',
    'convert ipv4 to ipv6',
    '::ffff',
    '6to4 address',
    'nat64 address',
    'ipv4 in ipv6',
  ],
  related: ['ipv6-to-ipv4', 'ipv4-to-integer', 'subnet-calculator', 'ipv6-ula-generator'],
  inverse: 'ipv6-to-ipv4',
  roundTrip: true,
}
