export default {
  slug: 'pem-to-jwk',
  title: 'PEM to JWK',
  description:
    'Convert a PEM public or private key (RSA, EC, Ed25519 or X25519) to a JSON Web Key, entirely in your browser.',
  kind: 'transform',
  keywords: [
    'pem to json web key',
    'spki to jwk',
    'pkcs8 to jwk',
    'public key to jwk',
    'ec private key to jwk',
    'jwks',
  ],
  related: ['jwk-to-pem', 'jwt-decoder', 'asn1-parser'],
  inverse: 'jwk-to-pem',
  roundTrip: true,
  notice:
    'Keys never leave this page, but treat private keys with care: paste them only on a device you trust.',
}
