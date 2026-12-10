import { jwkToPem } from '#lib/crypto/keys.js'

export const inputLabel = 'JWK'
export const outputLabel = 'PEM key'

export const run = (input) => jwkToPem(input)

export const examples = [
  {
    input:
      '{\n  "kty": "EC",\n  "crv": "P-256",\n  "x": "Q4wiUxfGkdT2Bpe0DHu5tsJ35dxCU9zjOAULVjtifdY",\n  "y": "aEtsQ0q_Hzyb4OOmPWVjRN0muWLJ1jxv-k0ButwsYqg"\n}',
    output:
      '-----BEGIN PUBLIC KEY-----\nMFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEQ4wiUxfGkdT2Bpe0DHu5tsJ35dxC\nU9zjOAULVjtifdZoS2xDSr8fPJvg46Y9ZWNE3Sa5YsnWPG/6TQG63CxiqA==\n-----END PUBLIC KEY-----',
  },
  {
    input:
      '{\n  "kty": "OKP",\n  "crv": "Ed25519",\n  "x": "VFYbiHzVaujVlYcBWRby2VfZhVcQvTIZbt2UPIBqMYo"\n}',
    output:
      '-----BEGIN PUBLIC KEY-----\nMCowBQYDK2VwAyEAVFYbiHzVaujVlYcBWRby2VfZhVcQvTIZbt2UPIBqMYo=\n-----END PUBLIC KEY-----',
  },
]

export const invalid = ['{', '{"kty":"oct","k":"AA"}']
