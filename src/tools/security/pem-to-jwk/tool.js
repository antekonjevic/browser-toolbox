import { pemToJwk } from '#lib/crypto/keys.js'

export const inputLabel = 'PEM key'
export const outputLabel = 'JWK'

export const run = async (input) => JSON.stringify(await pemToJwk(input), null, 2)

export const examples = [
  {
    input:
      '-----BEGIN PUBLIC KEY-----\nMFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEQ4wiUxfGkdT2Bpe0DHu5tsJ35dxC\nU9zjOAULVjtifdZoS2xDSr8fPJvg46Y9ZWNE3Sa5YsnWPG/6TQG63CxiqA==\n-----END PUBLIC KEY-----',
    output:
      '{\n  "kty": "EC",\n  "crv": "P-256",\n  "x": "Q4wiUxfGkdT2Bpe0DHu5tsJ35dxCU9zjOAULVjtifdY",\n  "y": "aEtsQ0q_Hzyb4OOmPWVjRN0muWLJ1jxv-k0ButwsYqg"\n}',
  },
  {
    input:
      '-----BEGIN PUBLIC KEY-----\nMCowBQYDK2VwAyEAVFYbiHzVaujVlYcBWRby2VfZhVcQvTIZbt2UPIBqMYo=\n-----END PUBLIC KEY-----',
    output:
      '{\n  "kty": "OKP",\n  "crv": "Ed25519",\n  "x": "VFYbiHzVaujVlYcBWRby2VfZhVcQvTIZbt2UPIBqMYo"\n}',
  },
]

export const invalid = ['not a key', '-----BEGIN CERTIFICATE-----\nAAAA\n-----END CERTIFICATE-----']
