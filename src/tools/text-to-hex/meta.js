export default {
  slug: 'text-to-hex',
  title: 'Text to hex',
  description:
    'Convert text to hexadecimal bytes using UTF-8, with or without spaces between the bytes, so emoji and accents work too.',
  category: 'encoding',
  kind: 'transform',
  keywords: ['hexadecimal', 'hex encode', 'string to hex', 'utf-8 to hex'],
  related: ['hex-to-decimal', 'text-to-binary', 'text-to-utf8-bytes'],
  inverse: 'hex-to-text',
  roundTrip: true,
}
