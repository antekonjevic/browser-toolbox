export default {
  slug: 'binary-to-decimal',
  title: 'Binary to decimal',
  description:
    'Convert binary numbers to decimal, one per line. Accepts 0b prefixes and spaces between bits.',
  category: 'encoding',
  kind: 'transform',
  keywords: ['binary decimal converter', 'convert binary to decimal', 'bin', 'dec'],
  related: ['hex-to-decimal', 'binary-to-hex', 'octal-to-decimal', 'number-base-converter'],
  inverse: 'decimal-to-binary',
  roundTrip: true,
}
