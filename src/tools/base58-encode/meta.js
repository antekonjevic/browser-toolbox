export default {
  slug: 'base58-encode',
  title: 'Base58 encode',
  description:
    'Encode text or bytes as Base58 with the Bitcoin alphabet, which leaves out look-alike characters such as 0, O, I and l.',
  category: 'encoding',
  kind: 'transform',
  keywords: ['base 58', 'bitcoin base58', 'b58', 'ipfs cid', 'base58 encoder'],
  related: ['base58-decode', 'base64-encode'],
  inverse: 'base58-decode',
  roundTrip: true,
}
