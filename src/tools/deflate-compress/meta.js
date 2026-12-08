export default {
  slug: 'deflate-compress',
  title: 'Deflate compress',
  description:
    'Compress text with raw deflate (RFC 1951, no header), as used inside ZIP files and some URL formats.',
  category: 'encoding',
  kind: 'transform',
  keywords: ['deflate raw', 'rfc 1951', 'inflate', 'compress text'],
  related: ['deflate-decompress', 'gzip-compress', 'zlib-compress'],
  inverse: 'deflate-decompress',
  roundTrip: true,
}
