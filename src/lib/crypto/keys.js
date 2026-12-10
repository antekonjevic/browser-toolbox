// Converting keys between PEM and JWK (RFC 7517) with Web Crypto.
import { base64ToBytes, bytesToBase64 } from '#lib/binary/base64.js'
import { ToolError } from '#toolkit/tool-error.js'

// ---- A little DER, enough to read and write key wrappers --------------------

function readDer(bytes, pos = 0) {
  const tag = bytes[pos]
  let length = bytes[pos + 1]
  let start = pos + 2
  if (length & 0x80) {
    const count = length & 0x7f
    length = 0
    for (let i = 0; i < count; i++) length = length * 256 + bytes[start + i]
    start += count
  }
  if (tag === undefined || start + length > bytes.length) {
    throw new ToolError('This key is damaged: its DER structure is cut short.')
  }
  return { tag, start, end: start + length, body: bytes.subarray(start, start + length) }
}

function children(bytes, node) {
  const list = []
  for (let pos = node.start; pos < node.end;) {
    const child = readDer(bytes, pos)
    list.push(child)
    pos = child.end
  }
  return list
}

function oidString(body) {
  const parts = [Math.floor(body[0] / 40), body[0] % 40]
  let value = 0
  for (const byte of body.subarray(1)) {
    value = value * 128 + (byte & 0x7f)
    if (!(byte & 0x80)) {
      parts.push(value)
      value = 0
    }
  }
  return parts.join('.')
}

function derLength(length) {
  if (length < 0x80) return [length]
  const bytes = []
  for (let n = length; n > 0; n = Math.floor(n / 256)) bytes.unshift(n & 255)
  return [0x80 | bytes.length, ...bytes]
}

const der = (tag, ...parts) => {
  const body = parts.flatMap((part) => [...part])
  return Uint8Array.from([tag, ...derLength(body.length), ...body])
}

// rsaEncryption, with its NULL parameters.
const RSA_ALGORITHM = der(0x30, der(0x06, [42, 134, 72, 134, 247, 13, 1, 1, 1]), [0x05, 0x00])

// ---- PEM ----------------------------------------------------------------------

/** Every PEM block in the text, as { label, bytes }. */
export function readPem(text) {
  const blocks = [...text.matchAll(/-----BEGIN ([A-Z0-9 ]+)-----([\s\S]*?)-----END \1-----/g)]
  if (blocks.length === 0) {
    throw new ToolError(
      'No PEM key found. A key starts with a line such as -----BEGIN PUBLIC KEY-----.',
    )
  }
  return blocks.map(([, label, body]) => ({ label, bytes: base64ToBytes(body) }))
}

export function writePem(label, bytes) {
  const lines = bytesToBase64(bytes).match(/.{1,64}/g)
  return [`-----BEGIN ${label}-----`, ...lines, `-----END ${label}-----`].join('\n')
}

// ---- Algorithms ----------------------------------------------------------------

const CURVES = {
  '1.2.840.10045.3.1.7': 'P-256',
  '1.3.132.0.34': 'P-384',
  '1.3.132.0.35': 'P-521',
}

const unreadable = () =>
  new ToolError('This key could not be read. It may be damaged, or not the kind its label says.')

/** The Web Crypto algorithm for a key's AlgorithmIdentifier. */
function algorithmFor(bytes, identifier) {
  if (identifier?.tag !== 0x30) throw unreadable()
  const [oid, params] = children(bytes, identifier)
  switch (oidString(oid.body)) {
    case '1.2.840.113549.1.1.1':
      return { name: 'RSA-PSS', hash: 'SHA-256' }
    case '1.2.840.10045.2.1': {
      const namedCurve = params?.tag === 0x06 ? CURVES[oidString(params.body)] : undefined
      if (!namedCurve) throw new ToolError('This EC key uses a curve browsers do not support.')
      return { name: 'ECDSA', namedCurve }
    }
    case '1.3.101.112':
      return { name: 'Ed25519' }
    case '1.3.101.110':
      return { name: 'X25519' }
    default:
      throw new ToolError(
        `This key’s algorithm (${oidString(oid.body)}) is not one browsers support: RSA, EC (P-256, P-384, P-521), Ed25519 or X25519.`,
      )
  }
}

const usages = (algorithm, isPrivate) => {
  if (algorithm.name === 'X25519') return isPrivate ? ['deriveBits'] : []
  return isPrivate ? ['sign'] : ['verify']
}

// The order keys are written in, so every browser gives the same JSON.
const JWK_ORDER = ['kty', 'crv', 'n', 'e', 'x', 'y', 'd', 'p', 'q', 'dp', 'dq', 'qi']
const tidyJwk = (jwk) =>
  Object.fromEntries(JWK_ORDER.filter((k) => k in jwk).map((k) => [k, jwk[k]]))

async function exportJwk(format, bytes, algorithm) {
  try {
    const key = await crypto.subtle.importKey(
      format,
      bytes,
      algorithm,
      true,
      usages(algorithm, format === 'pkcs8'),
    )
    return tidyJwk(await crypto.subtle.exportKey('jwk', key))
  } catch {
    throw unreadable()
  }
}

async function pemBlockToJwk({ label, bytes }) {
  const top = readDer(bytes)
  if (label === 'PUBLIC KEY') {
    return exportJwk('spki', bytes, algorithmFor(bytes, children(bytes, top)[0]))
  }
  if (label === 'PRIVATE KEY') {
    return exportJwk('pkcs8', bytes, algorithmFor(bytes, children(bytes, top)[1]))
  }
  // PKCS #1 RSA keys: wrapped in SPKI or PKCS #8, which browsers read.
  if (label === 'RSA PUBLIC KEY') {
    const spki = der(0x30, RSA_ALGORITHM, der(0x03, [0], bytes))
    return exportJwk('spki', spki, { name: 'RSA-PSS', hash: 'SHA-256' })
  }
  if (label === 'RSA PRIVATE KEY') {
    const pkcs8 = der(0x30, [0x02, 0x01, 0x00], RSA_ALGORITHM, der(0x04, bytes))
    return exportJwk('pkcs8', pkcs8, { name: 'RSA-PSS', hash: 'SHA-256' })
  }
  if (label === 'EC PRIVATE KEY') {
    const pkcs8 = wrapSec1(bytes)
    return exportJwk('pkcs8', pkcs8.bytes, pkcs8.algorithm)
  }
  throw new ToolError(
    `“${label}” is not a key this tool reads. Use a PUBLIC KEY or PRIVATE KEY block.`,
  )
}

// id-ecPublicKey, the algorithm of every EC key.
const EC_PUBLIC_KEY = der(0x06, [42, 134, 72, 206, 61, 2, 1])

/** An EC key in SEC 1 form (BEGIN EC PRIVATE KEY) wrapped in PKCS #8, with its algorithm. */
function wrapSec1(bytes) {
  // The curve is in the optional [0] member of the SEC 1 structure.
  const curve = children(bytes, readDer(bytes)).find((node) => node.tag === 0xa0)
  if (!curve) {
    throw new ToolError(
      'This EC key does not say which curve it is on. Convert it to PKCS #8 first: openssl pkcs8 -topk8 -nocrypt -in key.pem',
    )
  }
  const identifier = der(0x30, EC_PUBLIC_KEY, bytes.subarray(curve.start, curve.end))
  return {
    bytes: der(0x30, [0x02, 0x01, 0x00], identifier, der(0x04, bytes)),
    algorithm: algorithmFor(identifier, readDer(identifier)),
  }
}

/**
 * The private key in a PEM text, ready for Web Crypto: its PKCS #8 bytes and
 * the algorithm to import it with. The older RSA (PKCS #1) and EC (SEC 1)
 * forms are wrapped in PKCS #8.
 */
export function readPrivateKey(text) {
  const blocks = readPem(text)
  const block = blocks.find(({ label }) => label.endsWith('PRIVATE KEY'))
  if (!block) {
    throw new ToolError(
      `This is a ${blocks[0].label.replace(/^(RSA|EC) /, '').toLowerCase()}, not a private key. Signing needs the private key: a block that starts with -----BEGIN PRIVATE KEY-----.`,
    )
  }
  const { label, bytes } = block
  if (label === 'ENCRYPTED PRIVATE KEY') {
    throw new ToolError(
      'This key is protected by a password. Remove it first: openssl pkcs8 -in key.pem -out plain.pem',
    )
  }
  const top = readDer(bytes)
  if (label === 'RSA PRIVATE KEY') {
    return {
      bytes: der(0x30, [0x02, 0x01, 0x00], RSA_ALGORITHM, der(0x04, bytes)),
      algorithm: { name: 'RSA-PSS', hash: 'SHA-256' },
    }
  }
  if (label === 'EC PRIVATE KEY') return wrapSec1(bytes)
  if (label !== 'PRIVATE KEY') {
    throw new ToolError(`“${label}” is not a key this tool reads. Use a PRIVATE KEY block.`)
  }
  return { bytes, algorithm: algorithmFor(bytes, children(bytes, top)[1]) }
}

/** One JWK for one PEM key; a JWK Set ({ keys }) for several. */
export async function pemToJwk(text) {
  const keys = await Promise.all(readPem(text).map(pemBlockToJwk))
  return keys.length === 1 ? keys[0] : { keys }
}

// ---- JWK to PEM ---------------------------------------------------------------

function algorithmForJwk(jwk) {
  if (jwk.kty === 'RSA') return { name: 'RSA-PSS', hash: 'SHA-256' }
  if (jwk.kty === 'EC' && Object.values(CURVES).includes(jwk.crv)) {
    return { name: 'ECDSA', namedCurve: jwk.crv }
  }
  if (jwk.kty === 'OKP' && (jwk.crv === 'Ed25519' || jwk.crv === 'X25519')) return { name: jwk.crv }
  throw new ToolError(
    `This JWK (kty “${jwk.kty}”${jwk.crv ? `, crv “${jwk.crv}”` : ''}) is not a kind browsers support: RSA, EC (P-256, P-384, P-521), Ed25519 or X25519.`,
  )
}

async function jwkToPemBlock(jwk) {
  if (typeof jwk !== 'object' || jwk === null || !jwk.kty) {
    throw new ToolError('A JWK must be a JSON object with a “kty” member.')
  }
  const algorithm = algorithmForJwk(jwk)
  const isPrivate = 'd' in jwk
  // alg, use and key_ops are left out: they would have to match how the key is imported here.
  const material = tidyJwk(jwk)
  try {
    const key = await crypto.subtle.importKey(
      'jwk',
      material,
      algorithm,
      true,
      usages(algorithm, isPrivate),
    )
    const bytes = new Uint8Array(await crypto.subtle.exportKey(isPrivate ? 'pkcs8' : 'spki', key))
    return writePem(isPrivate ? 'PRIVATE KEY' : 'PUBLIC KEY', bytes)
  } catch {
    throw new ToolError('This JWK could not be read: a member is missing or has the wrong length.')
  }
}

/** A JWK, or a JWK Set, as PEM blocks. */
export async function jwkToPem(text) {
  let value
  try {
    value = JSON.parse(text)
  } catch {
    throw new ToolError('This is not valid JSON.')
  }
  const list = Array.isArray(value?.keys) ? value.keys : [value]
  return (await Promise.all(list.map(jwkToPemBlock))).join('\n')
}

// ---- New RSA keys ---------------------------------------------------------------

export const RSA_SIZES = [2048, 3072, 4096]

/**
 * A new RSA key pair, made by the browser: `{ privateKey, publicKey }` as PEM.
 * The private key is PKCS #8 (BEGIN PRIVATE KEY) or, with `pkcs1`, the older
 * form (BEGIN RSA PRIVATE KEY); the public key is always BEGIN PUBLIC KEY.
 */
export async function generateRsaPem(bits, pkcs1 = false) {
  if (!RSA_SIZES.includes(bits)) {
    throw new ToolError(
      `An RSA key has ${RSA_SIZES.join(', ').replace(/, (\d+)$/, ' or $1')} bits here.`,
    )
  }
  const pair = await crypto.subtle.generateKey(
    {
      name: 'RSASSA-PKCS1-v1_5',
      modulusLength: bits,
      publicExponent: Uint8Array.of(1, 0, 1),
      hash: 'SHA-256',
    },
    true,
    ['sign', 'verify'],
  )
  const pkcs8 = new Uint8Array(await crypto.subtle.exportKey('pkcs8', pair.privateKey))
  const spki = new Uint8Array(await crypto.subtle.exportKey('spki', pair.publicKey))
  // PKCS #8 is the older form with a wrapper that names the algorithm around it.
  const inner = () => children(pkcs8, readDer(pkcs8))[2].body
  return {
    privateKey: pkcs1 ? writePem('RSA PRIVATE KEY', inner()) : writePem('PRIVATE KEY', pkcs8),
    publicKey: writePem('PUBLIC KEY', spki),
  }
}
