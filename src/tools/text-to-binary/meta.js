export default {
  slug: 'text-to-binary',
  title: 'Text to binary',
  description:
    'Convert text to binary code, eight bits per byte using UTF-8, with or without spaces between the bytes.',
  category: 'encoding',
  kind: 'transform',
  keywords: ['binary code', 'ones and zeros', 'string to binary', 'utf-8 to binary'],
  related: ['binary-to-decimal', 'text-to-hex', 'text-to-octal'],
  inverse: 'binary-to-text',
  roundTrip: true,
}
