export default {
  slug: 'base45-encode',
  title: 'Base45 encode',
  description:
    'Encode text or bytes as Base45 (RFC 9285), the QR-code-friendly encoding used by EU digital COVID certificates.',
  category: 'encoding',
  kind: 'transform',
  keywords: ['base 45', 'rfc 9285', 'qr code encoding', 'eu dcc', 'base45 encoder'],
  related: ['base45-decode', 'base64-encode'],
  inverse: 'base45-decode',
  roundTrip: true,
}
