export default {
  slug: 'base32-encode',
  title: 'Base32 encode',
  description:
    'Encode text or bytes as Base32 (RFC 4648), the A–Z and 2–7 alphabet used in TOTP secrets and some file names.',
  category: 'encoding',
  kind: 'transform',
  keywords: ['base 32', 'rfc 4648', 'totp secret', 'b32', 'base32 encoder'],
  related: ['base32-decode', 'base64-encode'],
  inverse: 'base32-decode',
  roundTrip: true,
}
