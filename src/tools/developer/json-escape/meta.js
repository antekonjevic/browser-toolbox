export default {
  slug: 'json-escape',
  title: 'JSON escape',
  description:
    'Escape text so it fits inside a JSON string: quotes, backslashes, line breaks and control characters, with optional \\u escapes.',
  kind: 'transform',
  keywords: [
    'json string escape',
    'escape json',
    'json stringify',
    'escape quotes for json',
    'json encode string',
    'escape newline json',
  ],
  related: ['json-unescape', 'json-formatter', 'unicode-escape', 'sql-escape'],
  inverse: 'json-unescape',
  roundTrip: true,
}
