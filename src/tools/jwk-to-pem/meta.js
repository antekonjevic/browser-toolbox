export default {
  slug: 'jwk-to-pem',
  title: 'JWK to PEM',
  description:
    'Convert a JSON Web Key or a JWK Set to PEM (SPKI public or PKCS #8 private keys), entirely in your browser.',
  category: 'encoding',
  kind: 'transform',
  keywords: ['json web key to pem', 'jwk to spki', 'jwks to pem', 'jwk converter'],
  related: ['pem-to-jwk', 'jwt-decoder'],
  inverse: 'pem-to-jwk',
  notice:
    'Keys never leave this page, but treat private keys with care: paste them only on a device you trust.',
}
