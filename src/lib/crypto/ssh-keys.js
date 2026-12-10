// SSH key pairs in the formats OpenSSH reads: the private key as an
// "OPENSSH PRIVATE KEY" block (the format of the file PROTOCOL.key in the
// OpenSSH sources), without a passphrase, and the public key as the one line
// that goes into authorized_keys.
import { base64ToBytes, bytesToBase64 } from '#lib/binary/base64.js'
import { utf8 } from '#lib/binary/bytes.js'
import { ToolError } from '#toolkit/tool-error.js'

export const SSH_RSA_SIZES = [3072, 4096]

function join(...parts) {
  const all = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0))
  let at = 0
  for (const part of parts) {
    all.set(part, at)
    at += part.length
  }
  return all
}

const uint32 = (value) => Uint8Array.of(value >>> 24, value >>> 16, value >>> 8, value)
/** Bytes, or text, with their length in front. */
const string = (value) => {
  const bytes = typeof value === 'string' ? utf8(value) : value
  return join(uint32(bytes.length), bytes)
}
/**
 * A whole number: one zero byte in front when the first bit is set, so that
 * it is not read as negative. The numbers of a JWK have no zeros in front.
 */
const mpint = (bytes) => string(bytes[0] & 0x80 ? join(Uint8Array.of(0), bytes) : bytes)

// What comes before the 32 secret bytes of an Ed25519 key in PKCS #8.
const ED25519_PKCS8 = Uint8Array.of(48, 46, 2, 1, 0, 48, 5, 6, 3, 43, 101, 112, 4, 34, 4, 32)

/** The Ed25519 key pair that belongs to 32 secret bytes: `{ type, publicBlob, privateFields }`. */
async function ed25519(secret) {
  let jwk
  try {
    const key = await crypto.subtle.importKey(
      'pkcs8',
      join(ED25519_PKCS8, secret),
      'Ed25519',
      true,
      ['sign'],
    )
    jwk = await crypto.subtle.exportKey('jwk', key)
  } catch {
    throw new ToolError(
      'This browser cannot make Ed25519 keys yet. Choose RSA, or use a newer browser.',
    )
  }
  const publicKey = base64ToBytes(jwk.x)
  const type = 'ssh-ed25519'
  return {
    type,
    publicBlob: join(string(type), string(publicKey)),
    // OpenSSH keeps the secret bytes with the public key after them.
    privateFields: join(string(type), string(publicKey), string(join(secret, publicKey))),
  }
}

/** A new RSA key pair of `bits` bits, made by the browser. */
async function rsa(bits) {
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
  const jwk = await crypto.subtle.exportKey('jwk', pair.privateKey)
  const part = (name) => mpint(base64ToBytes(jwk[name]))
  const type = 'ssh-rsa'
  return {
    type,
    publicBlob: join(string(type), part('e'), part('n')),
    privateFields: join(
      string(type),
      part('n'),
      part('e'),
      part('d'),
      part('qi'),
      part('p'),
      part('q'),
    ),
  }
}

function privateKeyBlock({ publicBlob, privateFields }, comment, check) {
  // The same four bytes twice: how OpenSSH sees that a key was decrypted right.
  const secret = join(check, check, privateFields, string(comment))
  // Filled up to a multiple of 8 bytes with 1, 2, 3 and so on.
  const padding = Uint8Array.from({ length: (8 - (secret.length % 8)) % 8 }, (_, i) => i + 1)
  const blob = join(
    utf8('openssh-key-v1\0'),
    string('none'),
    string('none'),
    string(''),
    uint32(1),
    string(publicBlob),
    string(join(secret, padding)),
  )
  return [
    '-----BEGIN OPENSSH PRIVATE KEY-----',
    ...bytesToBase64(blob).match(/.{1,70}/g),
    '-----END OPENSSH PRIVATE KEY-----',
  ].join('\n')
}

/**
 * A new key pair: `{ privateKey, publicKey, fingerprint }`. `type` is
 * "ed25519" or "rsa" (with `bits`). An Ed25519 key comes from 32 bytes of
 * `random`; an RSA key is made by the browser itself. The comment is a label
 * at the end of the public key, usually user@host.
 */
export async function sshKeyPair({ type, bits, comment = '' }, random) {
  const label = comment.trim()
  if (/[\r\n]/.test(label)) throw new ToolError('The comment must be one line.')
  if (type === 'rsa' && !SSH_RSA_SIZES.includes(bits)) {
    throw new ToolError(`An RSA key has ${SSH_RSA_SIZES.join(' or ')} bits here.`)
  }
  const key = type === 'rsa' ? await rsa(bits) : await ed25519(random.bytes(32))
  const digest = await crypto.subtle.digest('SHA-256', key.publicBlob)
  return {
    privateKey: privateKeyBlock(key, label, random.bytes(4)),
    publicKey: [key.type, bytesToBase64(key.publicBlob), label].filter(Boolean).join(' '),
    // As ssh-keygen -l shows it.
    fingerprint: `SHA256:${bytesToBase64(new Uint8Array(digest)).replace(/=+$/, '')}`,
  }
}
