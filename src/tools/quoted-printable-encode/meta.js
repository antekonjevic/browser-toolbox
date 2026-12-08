export default {
  slug: 'quoted-printable-encode',
  title: 'Quoted-printable encode',
  description:
    'Encode text as quoted-printable (RFC 2045) for email, with =XX for special bytes and lines kept within 76 characters.',
  category: 'encoding',
  kind: 'transform',
  keywords: ['qp encode', 'mime encoding', 'email encoding', 'content-transfer-encoding'],
  related: ['quoted-printable-decode', 'base64-encode'],
  inverse: 'quoted-printable-decode',
  roundTrip: true,
}
