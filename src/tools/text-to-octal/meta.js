export default {
  slug: 'text-to-octal',
  title: 'Text to octal',
  description:
    'Convert text to octal bytes, three digits per byte using UTF-8, as used in some escape sequences.',
  category: 'encoding',
  kind: 'transform',
  keywords: ['base 8', 'octal bytes', 'string to octal', 'utf-8 to octal'],
  related: ['octal-to-decimal', 'text-to-hex', 'text-to-binary'],
  inverse: 'octal-to-text',
  roundTrip: true,
}
