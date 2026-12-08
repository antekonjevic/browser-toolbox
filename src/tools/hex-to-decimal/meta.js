export default {
  slug: 'hex-to-decimal',
  title: 'Hex to decimal',
  description:
    'Convert hexadecimal numbers to decimal, one per line, including very large values and 0x prefixes.',
  category: 'encoding',
  kind: 'transform',
  keywords: ['hex decimal converter', 'convert hex to decimal', 'hexadecimal', 'dec'],
  related: ['hex-to-binary', 'binary-to-decimal', 'octal-to-decimal', 'number-base-converter'],
  inverse: 'decimal-to-hex',
  roundTrip: true,
}
