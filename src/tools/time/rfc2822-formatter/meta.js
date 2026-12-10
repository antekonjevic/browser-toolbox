export default {
  slug: 'rfc2822-formatter',
  title: 'RFC 2822 date formatter',
  description:
    'Rewrite dates the way email and HTTP headers write them: Sat, 31 Jan 2026 14:30:00 +0100 (RFC 2822) or the GMT form of an HTTP Date header.',
  kind: 'transform',
  keywords: [
    'rfc 2822',
    'rfc 5322',
    'email date',
    'http date',
    'date header',
    'rfc 1123',
    'gmt',
    'last-modified',
  ],
  related: [
    'iso8601-formatter',
    'timestamp-to-date',
    'date-to-timestamp',
    'cache-control-generator',
  ],
}
