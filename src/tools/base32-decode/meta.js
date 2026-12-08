export default {
  slug: 'base32-decode',
  title: 'Base32 decode',
  description:
    'Decode Base32 (RFC 4648) back to text or hex bytes. Lowercase input and missing padding are accepted.',
  category: 'encoding',
  kind: 'transform',
  keywords: ['base 32', 'rfc 4648', 'totp secret', 'b32', 'base32 decoder'],
  related: ['base32-encode', 'base64-decode'],
  inverse: 'base32-encode',
}
