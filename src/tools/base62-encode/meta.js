export default {
  slug: 'base62-encode',
  title: 'Base62 encode',
  description:
    'Encode text or bytes as Base62, using only digits and letters, which makes it safe in URLs and file names.',
  category: 'encoding',
  kind: 'transform',
  keywords: ['base 62', 'b62', 'url-safe id', 'short id', 'base62 encoder'],
  related: ['base62-decode', 'base64-encode'],
  inverse: 'base62-decode',
  roundTrip: true,
}
