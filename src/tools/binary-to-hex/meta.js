export default {
  slug: 'binary-to-hex',
  title: 'Binary to hex',
  description:
    'Convert binary numbers to hexadecimal, one per line. Spaces between groups of bits are ignored.',
  category: 'encoding',
  kind: 'transform',
  keywords: ['binary hex converter', 'convert binary to hex', 'bin', 'hexadecimal'],
  related: ['decimal-to-hex', 'binary-to-decimal', 'binary-to-octal', 'number-base-converter'],
  inverse: 'hex-to-binary',
  roundTrip: true,
}
