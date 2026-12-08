export default {
  slug: 'text-to-ascii',
  title: 'Text to ASCII codes',
  description:
    'Turn text into ASCII character codes in decimal. Characters beyond ASCII get their Unicode code point.',
  category: 'encoding',
  kind: 'transform',
  keywords: ['ascii code', 'char code', 'character codes', 'code points'],
  related: ['text-to-hex', 'ascii-table', 'text-to-utf8-bytes'],
  inverse: 'ascii-to-text',
  roundTrip: true,
}
