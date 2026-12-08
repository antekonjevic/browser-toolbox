export default {
  slug: 'utf8-bytes-to-text',
  title: 'UTF-8 bytes to text',
  description:
    'Decode UTF-8 bytes written as hex, \\x escapes, %XX or decimal numbers back into readable text.',
  category: 'encoding',
  kind: 'transform',
  keywords: ['utf-8 decoder', 'utf8 decode', 'bytes to string', 'decode escape sequence'],
  related: ['hex-to-text', 'utf8-validator', 'unicode-unescape'],
  inverse: 'text-to-utf8-bytes',
}
