import { base64ToBytes } from '#lib/binary/base64.js'
import { utf8 } from '#lib/binary/bytes.js'
import { JWT_ALGORITHMS, signJwt, usesSecret } from '#lib/crypto/jwt.js'
import { ToolError } from '#toolkit/tool-error.js'

const withSecret = ({ algorithm }) => usesSecret(algorithm)

export const fields = [
  { id: 'algorithm', type: 'select', label: 'Algorithm', data: JWT_ALGORITHMS, default: 'HS256' },
  {
    id: 'expires',
    type: 'select',
    label: 'Expires (exp)',
    data: [
      { value: '', label: 'As the payload says' },
      { value: '300', label: 'In 5 minutes' },
      { value: '3600', label: 'In 1 hour' },
      { value: '86400', label: 'In 1 day' },
      { value: '604800', label: 'In 7 days' },
      { value: '2592000', label: 'In 30 days' },
      { value: '31536000', label: 'In 1 year' },
    ],
    default: '',
  },
  {
    id: 'payload',
    type: 'textarea',
    label: 'Payload (JSON)',
    default: '{\n  "sub": "1234567890",\n  "name": "Ada Lovelace",\n  "admin": true\n}',
    required: true,
    rows: 7,
  },
  {
    id: 'secret',
    type: 'text',
    label: 'Secret',
    default: '',
    required: true,
    wide: true,
    description:
      'As long as the hash at least: 32 characters for HS256, 48 for HS384, 64 for HS512',
    show: withSecret,
  },
  {
    id: 'base64',
    type: 'switch',
    label: 'The secret is Base64-encoded',
    default: false,
    show: withSecret,
  },
  {
    id: 'key',
    type: 'textarea',
    label: 'Private key (PEM)',
    default: '',
    required: true,
    rows: 7,
    placeholder: '-----BEGIN PRIVATE KEY-----\n…\n-----END PRIVATE KEY-----',
    show: (values) => !withSecret(values),
  },
  { id: 'iat', type: 'switch', label: 'Add the time of signing (iat)', default: false },
  { id: 'kid', type: 'text', label: 'Key ID (kid), if the receiver needs one', default: '' },
]

export const outputLabel = 'Token'

export async function build(
  { algorithm, expires, payload, secret, base64, key, iat, kid },
  random,
  now,
) {
  let claims
  try {
    claims = JSON.parse(payload)
  } catch (error) {
    throw new ToolError(`The payload is not valid JSON: ${error.message}.`)
  }
  if (typeof claims !== 'object' || claims === null || Array.isArray(claims)) {
    throw new ToolError('The payload of a JWT is a JSON object, such as {"sub": "1234567890"}.')
  }
  const seconds = Math.floor(now.getTime() / 1000)
  if (iat) claims.iat = seconds
  if (expires !== '') claims.exp = seconds + Number(expires)
  return signJwt({
    algorithm,
    header: kid.trim() === '' ? {} : { kid: kid.trim() },
    payload: claims,
    secret: base64 ? base64ToBytes(secret) : utf8(secret),
    key,
  })
}

const SECRET = 'toolbox-example-secret-of-32-chars'
// The first test key of RFC 8032: public, and of no use as a secret.
const TEST_KEY =
  '-----BEGIN PRIVATE KEY-----\nMC4CAQAwBQYDK2VwBCIEIJ1hsZ3v/VpguoRK9JLsLMREScVpezJpGXA7rAMcrn9g\n-----END PRIVATE KEY-----'

export const examples = [
  {
    values: { secret: SECRET },
    output:
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkFkYSBMb3ZlbGFjZSIsImFkbWluIjp0cnVlfQ.OuhCLoZbMVNNXdxoPAnVT_85hyXd6cL-SobD-pkFv4g',
  },
  // The token jwt.io has shown for years.
  {
    values: {
      payload: '{"sub":"1234567890","name":"John Doe","iat":1516239022}',
      secret: 'your-256-bit-secret',
    },
    output:
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c',
  },
  {
    values: { algorithm: 'HS512', secret: SECRET, iat: true, expires: '3600', kid: ' key-2026 ' },
    now: '2026-03-01T12:00:00Z',
    output:
      'eyJhbGciOiJIUzUxMiIsInR5cCI6IkpXVCIsImtpZCI6ImtleS0yMDI2In0.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkFkYSBMb3ZlbGFjZSIsImFkbWluIjp0cnVlLCJpYXQiOjE3NzIzNjY0MDAsImV4cCI6MTc3MjM3MDAwMH0.S0crWB25wNRix_G3o24DswWbmM6KaU92BbjIgDrpxIj0idY-7j99Xh9WSpqqeLGawWJTCRRZs40q8TJZv1jb4g',
  },
  {
    values: {
      algorithm: 'HS384',
      secret: 'dG9vbGJveC1leGFtcGxlLXNlY3JldC1vZi0zMi1jaGFycw==',
      base64: true,
      payload: '{"exp": 1, "scope": ["read", "write"]}',
      expires: '300',
    },
    output:
      'eyJhbGciOiJIUzM4NCIsInR5cCI6IkpXVCJ9.eyJleHAiOjE3NjcyMjU5MDAsInNjb3BlIjpbInJlYWQiLCJ3cml0ZSJdfQ.r3wvA-_WqZrv47ISYiwKNRg8swQUSY-Y59Z-duUFv71pJKD6HIe4xNztzKtMTHm5',
  },
  // An Ed25519 signature is the same every time, so it can be written out.
  {
    values: {
      algorithm: 'EdDSA',
      key: TEST_KEY,
      payload: '{"sub":"1234567890","name":"Ada Lovelace"}',
    },
    output:
      'eyJhbGciOiJFZERTQSIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkFkYSBMb3ZlbGFjZSJ9.qAl-dqTXp9R8bU6kApKm61h-TcmS1-4CX7pgg3jho_h5F6RSfkP6lbXQEChpGTVQRDDidqtMfAxKsTtXcvSwAQ',
  },
  {
    values: {
      algorithm: 'Ed25519',
      key: TEST_KEY,
      payload: '{"sub":"1234567890","name":"Ada Lovelace"}',
    },
    output:
      'eyJhbGciOiJFZDI1NTE5IiwidHlwIjoiSldUIn0.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkFkYSBMb3ZlbGFjZSJ9.RexSHE7p9GQlGAnDwRvZUvee-RhlyA8IclWtoFImP9zfiaL97hL3roHdctyReMfgJ5OnfrlbIco-0nTEPA3dAg',
  },
]

export const invalid = [
  { values: { secret: SECRET, payload: '{"sub": }' } },
  { values: { secret: SECRET, payload: '["a"]' } },
  { values: { secret: SECRET, payload: 'null' } },
  { values: { secret: '!!!', base64: true } },
  { values: { algorithm: 'RS256', key: 'my key' } },
  { values: { algorithm: 'RS256', key: TEST_KEY } },
  {
    values: {
      algorithm: 'ES256',
      key: '-----BEGIN PUBLIC KEY-----\nMFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE\n-----END PUBLIC KEY-----',
    },
  },
]
