export default {
  slug: 'quoted-printable-decode',
  title: 'Quoted-printable decode',
  description:
    'Decode quoted-printable email text back to readable UTF-8, joining soft line breaks and turning =XX into bytes.',
  category: 'encoding',
  kind: 'transform',
  keywords: ['qp decode', 'mime decoding', 'decode email', '=C3=A9'],
  related: ['quoted-printable-encode', 'base64-decode'],
  inverse: 'quoted-printable-encode',
}
