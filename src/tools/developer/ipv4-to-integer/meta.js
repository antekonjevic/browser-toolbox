export default {
  slug: 'ipv4-to-integer',
  title: 'IPv4 to integer',
  description:
    'Convert IPv4 addresses to the whole numbers databases store them as, in decimal, hex or binary. One address per line.',
  kind: 'transform',
  keywords: [
    'ip to int',
    'ip to decimal',
    'ip to long',
    'inet_aton',
    'ip2long',
    'ip address to number',
  ],
  related: ['integer-to-ipv4', 'ipv4-to-ipv6', 'subnet-calculator', 'decimal-to-hex'],
  inverse: 'integer-to-ipv4',
  roundTrip: true,
}
