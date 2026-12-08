export default {
  slug: 'base92-encode',
  title: 'Base92 encode',
  description:
    'Encode text or bytes as Base92, which packs 13 bits into every two printable characters for shorter output.',
  category: 'encoding',
  kind: 'transform',
  keywords: ['base 92', 'b92', 'compact encoding', 'base92 encoder'],
  related: ['base92-decode', 'base64-encode'],
  inverse: 'base92-decode',
  roundTrip: true,
}
