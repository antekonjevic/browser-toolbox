export default {
  slug: 'hex-to-octal',
  title: 'Hex to octal',
  description:
    'Convert hexadecimal numbers to octal, one per line. Handles 0x prefixes and very large numbers.',
  category: 'encoding',
  kind: 'transform',
  keywords: ['hex octal converter', 'convert hex to octal', 'hexadecimal', 'oct'],
  related: ['hex-to-decimal', 'hex-to-binary', 'decimal-to-octal', 'number-base-converter'],
  inverse: 'octal-to-hex',
  roundTrip: true,
}
