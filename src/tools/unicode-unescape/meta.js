export default {
  slug: 'unicode-unescape',
  title: 'Unicode unescape',
  description:
    'Turn \\uXXXX, \\u{…}, \\UXXXXXXXX, \\xXX and U+XXXX sequences back into readable characters, emoji included.',
  category: 'encoding',
  kind: 'transform',
  keywords: ['unicode unescape', 'decode \\u', 'unescape unicode', 'json unicode decode'],
  related: ['unicode-escape', 'utf8-bytes-to-text', 'html-entity-decode'],
  inverse: 'unicode-escape',
}
