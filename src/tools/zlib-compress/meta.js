export default {
  slug: 'zlib-compress',
  title: 'Zlib compress',
  description:
    'Compress text with zlib (RFC 1950: deflate with a small header and checksum) and get Base64 or hex.',
  category: 'encoding',
  kind: 'transform',
  keywords: ['zlib deflate', 'rfc 1950', 'inflate', 'compress text'],
  related: ['zlib-decompress', 'gzip-compress', 'deflate-compress'],
  inverse: 'zlib-decompress',
  roundTrip: true,
}
