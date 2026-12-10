export default {
  slug: 'scrypt-hash-generator',
  title: 'scrypt hash generator',
  description:
    'Hash a password with scrypt: choose N, r, p, the salt and the length, and get a PHC string, hex or Base64. The password never leaves your browser.',
  kind: 'transform',
  keywords: [
    'scrypt',
    'scrypt online',
    'scrypt hash',
    'password hash',
    'key derivation',
    'scrypt calculator',
  ],
  notice:
    'The password is not sent or stored anywhere. For passwords that are kept in a database, OWASP advises a cost (N) of 131,072 (2^17) or more with r at 8 and p at 1. This page starts lower, so that it also answers quickly on a phone: raise N to what your system uses.',
  related: ['bcrypt-generator', 'sha3-hash-generator', 'password-generator', 'hmac-generator'],
}
