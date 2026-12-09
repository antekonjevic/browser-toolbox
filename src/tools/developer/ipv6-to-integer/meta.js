export default {
  slug: 'ipv6-to-integer',
  title: 'IPv6 to integer',
  description:
    'Convert IPv6 addresses to their 128-bit whole numbers, in decimal or hex. Any written form is read, one address per line.',
  kind: 'transform',
  keywords: [
    'ipv6 to decimal',
    'ipv6 to number',
    'ipv6 to int',
    'inet6_aton',
    '128 bit integer',
    'ipv6 to bigint',
  ],
  related: ['integer-to-ipv6', 'ipv4-to-integer', 'ipv6-to-ipv4', 'subnet-calculator'],
  inverse: 'integer-to-ipv6',
  roundTrip: true,
}
