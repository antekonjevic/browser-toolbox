export default {
  slug: 'base85-encode',
  title: 'Base85 encode',
  description:
    'Encode text or bytes as Base85, either Ascii85 (Adobe, PDF and PostScript) or Z85 (ZeroMQ), with optional <~ ~>.',
  category: 'encoding',
  kind: 'transform',
  keywords: ['ascii85', 'z85', 'base 85'],
  related: ['base85-decode', 'base64-encode'],
  inverse: 'base85-decode',
  roundTrip: true,
}
