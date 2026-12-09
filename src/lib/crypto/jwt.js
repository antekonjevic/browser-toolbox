// Reading and signing JSON Web Tokens (RFC 7519) in JWS compact serialization:
// three base64url parts, header.payload.signature.
import { base64ToBytes, bytesToBase64 } from '#lib/binary/base64.js'
import { utf8 } from '#lib/binary/bytes.js'
import { ToolError } from '#toolkit/tool-error.js'
import { hmac } from './hash.js'
import { readPrivateKey } from './keys.js'

function decodePart(part, name) {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(base64ToBytes(part))
  } catch {
    throw new ToolError(`The ${name} is not valid base64url text.`)
  }
}

/**
 * Splits and decodes a token. A leading "Bearer " is ignored. The payload is
 * parsed JSON, or null when it is not JSON (`payloadText` has it as text).
 * The signature is returned as it is: checking it needs the key.
 */
export function decodeJwt(input) {
  const parts = input
    .trim()
    .replace(/^Bearer\s+/i, '')
    .split('.')
  if (parts.length === 5) {
    throw new ToolError('This is an encrypted token (JWE): it cannot be read without the key.')
  }
  if (parts.length !== 3) {
    throw new ToolError(`A JWT has three parts separated by dots; this has ${parts.length}.`)
  }
  if (!parts.every((part) => /^[\w-]*$/.test(part))) {
    throw new ToolError('A JWT may only contain letters, digits, - and _ between its dots.')
  }
  let header
  try {
    header = JSON.parse(decodePart(parts[0], 'header'))
  } catch (error) {
    if (error instanceof ToolError) throw error
  }
  if (typeof header !== 'object' || header === null || Array.isArray(header)) {
    throw new ToolError('The header is not a JSON object.')
  }
  const payloadText = decodePart(parts[1], 'payload')
  let payload = null
  try {
    payload = JSON.parse(payloadText)
  } catch {
    // Not JSON: a JWS may carry any payload.
  }
  return { header, payload, payloadText, signature: parts[2] }
}

// ---- Signing (RFC 7518 section 3, RFC 8037 and RFC 9864) ------------------------

export const JWT_ALGORITHMS = [
  ...['HS256', 'HS384', 'HS512'].map((value) => [value, `HMAC with SHA-${value.slice(2)}`]),
  ...['RS256', 'RS384', 'RS512'].map((value) => [value, `RSA PKCS #1 with SHA-${value.slice(2)}`]),
  ...['PS256', 'PS384', 'PS512'].map((value) => [value, `RSA-PSS with SHA-${value.slice(2)}`]),
  ['ES256', 'ECDSA on P-256 with SHA-256'],
  ['ES384', 'ECDSA on P-384 with SHA-384'],
  ['ES512', 'ECDSA on P-521 with SHA-512'],
  // One signature under two names: libraries know the older one, RFC 9864 prefers the newer.
  ['EdDSA', 'Ed25519, under the name most libraries expect'],
  ['Ed25519', 'the same signature, under its newer name'],
].map(([value, label]) => ({ value, label: `${value}: ${label}` }))

/** Whether an algorithm signs with a shared secret, not with a private key. */
export const usesSecret = (algorithm) => algorithm.startsWith('HS')

const CURVES = { 256: 'P-256', 384: 'P-384', 512: 'P-521' }
const KEY_NAMES = {
  'RSA-PSS': 'an RSA key',
  ECDSA: 'an EC key',
  Ed25519: 'an Ed25519 key',
  X25519: 'an X25519 key',
}

// The kind of key each family of algorithms signs with.
const KEY_KINDS = { RS: 'RSA-PSS', PS: 'RSA-PSS', ES: 'ECDSA', Ed: 'Ed25519' }

async function signWithKey(algorithm, pem, data) {
  const family = algorithm.slice(0, 2)
  const bits = algorithm.slice(2)
  const hash = `SHA-${bits}`
  const { bytes, algorithm: kind } = readPrivateKey(pem)
  const wanted = KEY_KINDS[family]
  if (kind.name !== wanted) {
    throw new ToolError(
      `${algorithm} signs with ${KEY_NAMES[wanted]}; this is ${KEY_NAMES[kind.name]}.`,
    )
  }
  if (family === 'ES' && kind.namedCurve !== CURVES[bits]) {
    throw new ToolError(
      `${algorithm} needs a key on the curve ${CURVES[bits]}; this key is on ${kind.namedCurve}.`,
    )
  }
  const [importAs, signAs] = {
    RS: [{ name: 'RSASSA-PKCS1-v1_5', hash }, 'RSASSA-PKCS1-v1_5'],
    // The salt is as long as the hash (RFC 7518 section 3.5).
    PS: [
      { name: 'RSA-PSS', hash },
      { name: 'RSA-PSS', saltLength: bits / 8 },
    ],
    // Web Crypto writes the signature as r and s side by side, as JWS wants it.
    ES: [kind, { name: 'ECDSA', hash }],
    Ed: [kind, 'Ed25519'],
  }[family]
  let key
  try {
    key = await crypto.subtle.importKey('pkcs8', bytes, importAs, false, ['sign'])
  } catch {
    throw new ToolError(
      'This key could not be read. It may be damaged, or of a kind this browser does not support.',
    )
  }
  return new Uint8Array(await crypto.subtle.sign(signAs, key, data))
}

const part = (value) => bytesToBase64(utf8(JSON.stringify(value)), { urlSafe: true })

/**
 * A signed token. `secret` (bytes) signs the HS algorithms, `key` (a PEM
 * private key) the others. Members of `header` are added after alg and typ.
 */
export async function signJwt({ algorithm, header = {}, payload, secret, key }) {
  const input = `${part({ alg: algorithm, typ: 'JWT', ...header })}.${part(payload)}`
  const data = utf8(input)
  const signature = usesSecret(algorithm)
    ? await hmac(`SHA-${algorithm.slice(2)}`, secret, data)
    : await signWithKey(algorithm, key, data)
  return `${input}.${bytesToBase64(signature, { urlSafe: true })}`
}
