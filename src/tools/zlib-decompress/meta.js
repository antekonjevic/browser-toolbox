export default {
  slug: 'zlib-decompress',
  title: 'Zlib decompress',
  description:
    'Decompress zlib data (RFC 1950) given as Base64 or hex back to text. zlib data in Base64 often starts with eJ.',
  category: 'encoding',
  kind: 'transform',
  keywords: ['zlib deflate', 'rfc 1950', 'inflate', 'decompress text'],
  related: ['zlib-compress', 'gzip-decompress', 'deflate-decompress'],
  inverse: 'zlib-compress',
}
