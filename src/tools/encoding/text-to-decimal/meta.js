export default {
  slug: 'text-to-decimal',
  title: 'Text to decimal',
  description:
    'Convert text to decimal byte values (0 to 255) using UTF-8, separated by spaces, commas or line breaks.',
  kind: 'transform',
  keywords: ['string to decimal', 'decimal code', 'byte values', 'utf-8 to decimal'],
  related: ['text-to-binary', 'text-to-hex', 'text-to-ascii'],
  inverse: 'decimal-to-text',
  roundTrip: true,
}
