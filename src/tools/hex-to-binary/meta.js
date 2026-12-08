export default {
  slug: 'hex-to-binary',
  title: 'Hex to binary',
  description:
    'Convert hexadecimal numbers to binary, one per line. Handles 0x prefixes and numbers of any length.',
  category: 'encoding',
  kind: 'transform',
  keywords: ['hex binary converter', 'convert hex to binary', 'hexadecimal', 'bin'],
  related: ['hex-to-decimal', 'decimal-to-binary', 'octal-to-binary', 'number-base-converter'],
  inverse: 'binary-to-hex',
  roundTrip: true,
}
