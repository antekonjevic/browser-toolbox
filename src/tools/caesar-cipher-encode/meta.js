export default {
  slug: 'caesar-cipher-encode',
  title: 'Caesar cipher encode',
  description:
    'Encrypt text with a Caesar cipher by shifting each letter a chosen number of places through the alphabet.',
  category: 'encoding',
  kind: 'transform',
  keywords: ['caesar shift', 'shift cipher', 'caesar encrypt', 'classical cipher'],
  related: ['caesar-cipher-decode', 'rot13'],
  inverse: 'caesar-cipher-decode',
  roundTrip: true,
}
