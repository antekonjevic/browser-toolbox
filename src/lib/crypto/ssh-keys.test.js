import { Buffer } from 'node:buffer'
import { createPrivateKey, createPublicKey, sign, verify } from 'node:crypto'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { parseBytes } from '#lib/binary/bytes.js'
import { ToolError } from '#toolkit/tool-error.js'
import { toHex } from './hash.js'
import { seededRandom } from './random.js'
import { sshKeyPair } from './ssh-keys.js'

/** Reads the fields of an SSH structure: `string()` gives the next length-prefixed part. */
function reader(bytes) {
  let at = 0
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const take = (size) => bytes.subarray(at, (at += size))
  return {
    uint32: () => view.getUint32((at += 4) - 4),
    string: () => take(view.getUint32((at += 4) - 4)),
    take,
    rest: () => bytes.subarray(at),
  }
}
const text = (bytes) => new TextDecoder().decode(bytes)
const number = (bytes) => BigInt(`0x${toHex(bytes)}`)

/** Takes an OPENSSH PRIVATE KEY block apart. */
function openPrivateKey(pem) {
  const lines = pem.split('\n')
  expect(lines[0]).toBe('-----BEGIN OPENSSH PRIVATE KEY-----')
  expect(lines.at(-1)).toBe('-----END OPENSSH PRIVATE KEY-----')
  const body = lines.slice(1, -1)
  expect(body.slice(0, -1).every((line) => line.length === 70)).toBe(true)
  expect(body.at(-1).length).toBeLessThanOrEqual(70)
  const outer = reader(new Uint8Array(Buffer.from(body.join(''), 'base64')))
  expect(text(outer.take(15))).toBe('openssh-key-v1\0')
  expect(text(outer.string())).toBe('none')
  expect(text(outer.string())).toBe('none')
  expect(outer.string()).toHaveLength(0)
  expect(outer.uint32()).toBe(1)
  const publicBlob = outer.string()
  const secret = outer.string()
  expect(outer.rest()).toHaveLength(0)
  expect(secret.length % 8).toBe(0)
  const inner = reader(secret)
  expect(inner.uint32()).toBe(inner.uint32())
  return { publicBlob, inner }
}

afterEach(() => vi.restoreAllMocks())

describe('sshKeyPair', () => {
  it('makes the Ed25519 key that belongs to the random bytes', async () => {
    // RFC 8032, section 7.1, test 1.
    const secret = parseBytes(
      '9d61b19deffd5a60ba844af492ec2cc44449c5697b326919703bac031cae7f60',
      16,
    )
    const expected = 'd75a980182b10ab7d54bfed3c964073a0ee172f3daa62325af021a68f707511a'
    const random = { bytes: (size) => (size === 32 ? secret : Uint8Array.of(1, 2, 3, 4)) }
    const pair = await sshKeyPair({ type: 'ed25519', comment: ' me@laptop ' }, random)

    const [type, blob, comment] = pair.publicKey.split(' ')
    expect([type, comment]).toEqual(['ssh-ed25519', 'me@laptop'])
    const outer = reader(new Uint8Array(Buffer.from(blob, 'base64')))
    expect(text(outer.string())).toBe('ssh-ed25519')
    expect(toHex(outer.string())).toBe(expected)

    const { publicBlob, inner } = openPrivateKey(pair.privateKey)
    expect(Buffer.from(publicBlob).toString('base64')).toBe(blob)
    expect(text(inner.string())).toBe('ssh-ed25519')
    expect(toHex(inner.string())).toBe(expected)
    expect(toHex(inner.string())).toBe(toHex(secret) + expected)
    expect(text(inner.string())).toBe('me@laptop')
    const padding = [...inner.rest()]
    expect(padding).toEqual(padding.map((_, index) => index + 1))
    expect(padding.length).toBeLessThan(8)
    expect(pair.fingerprint).toMatch(/^SHA256:[A-Za-z0-9+/]{43}$/)
  })

  it('gives the same key for the same random bytes, and another for others', async () => {
    const first = await sshKeyPair({ type: 'ed25519' }, seededRandom(1))
    const again = await sshKeyPair({ type: 'ed25519' }, seededRandom(1))
    const other = await sshKeyPair({ type: 'ed25519' }, seededRandom(2))
    expect(again).toEqual(first)
    expect(other.publicKey).not.toBe(first.publicKey)
    // Without a comment the line ends after the key.
    expect(first.publicKey).toMatch(/^ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAI[A-Za-z0-9+/]{43}$/)
  })

  it('pads the private part whatever the length of the comment', async () => {
    for (let length = 0; length < 9; length++) {
      const pair = await sshKeyPair(
        { type: 'ed25519', comment: 'c'.repeat(length) },
        seededRandom(3),
      )
      openPrivateKey(pair.privateKey)
    }
  })

  it('makes an RSA key whose parts belong together', async () => {
    const pair = await sshKeyPair({ type: 'rsa', bits: 3072, comment: 'deploy' }, seededRandom(4))
    const [type, blob, comment] = pair.publicKey.split(' ')
    expect([type, comment]).toEqual(['ssh-rsa', 'deploy'])
    const { publicBlob, inner } = openPrivateKey(pair.privateKey)
    expect(Buffer.from(publicBlob).toString('base64')).toBe(blob)

    const outer = reader(publicBlob)
    expect(text(outer.string())).toBe('ssh-rsa')
    expect(number(outer.string())).toBe(65537n)
    const modulus = outer.string()
    // 3,072 bits with the first one set: a zero byte goes in front.
    expect(modulus).toHaveLength(385)
    expect(modulus[0]).toBe(0)
    expect(modulus[1] & 0x80).toBe(0x80)

    expect(text(inner.string())).toBe('ssh-rsa')
    const [n, e, d, iqmp, p, q] = Array.from({ length: 6 }, () => number(inner.string()))
    expect(n).toBe(number(modulus))
    expect(p * q).toBe(n)
    expect((iqmp * q) % p).toBe(1n)
    expect((e * d) % (((p - 1n) * (q - 1n)) / gcd(p - 1n, q - 1n))).toBe(1n)
    expect(text(inner.string())).toBe('deploy')
  }, 30_000)

  it('says so when the browser has no Ed25519', async () => {
    vi.spyOn(crypto.subtle, 'importKey').mockRejectedValueOnce(new Error('not supported'))
    await expect(sshKeyPair({ type: 'ed25519' }, seededRandom(5))).rejects.toThrow(
      'This browser cannot make Ed25519 keys yet.',
    )
  })

  it('refuses a comment of two lines and RSA sizes it does not offer', async () => {
    const random = seededRandom(6)
    await expect(sshKeyPair({ type: 'ed25519', comment: 'a\nb' }, random)).rejects.toThrow(
      ToolError,
    )
    await expect(sshKeyPair({ type: 'rsa', bits: 1024 }, random)).rejects.toThrow(
      'An RSA key has 3072 or 4096 bits here.',
    )
  })

  it('makes keys another implementation can sign and verify with', async () => {
    // Node reads the same 32 secret bytes; the public key it derives must be ours.
    const secret = seededRandom(7).bytes(32)
    const pair = await sshKeyPair({ type: 'ed25519' }, seededRandom(7))
    const der = Buffer.concat([Buffer.from('302e020100300506032b657004220420', 'hex'), secret])
    const privateKey = createPrivateKey({ key: der, format: 'der', type: 'pkcs8' })
    const jwk = createPublicKey(privateKey).export({ format: 'jwk' })
    const ours = reader(new Uint8Array(Buffer.from(pair.publicKey.split(' ')[1], 'base64')))
    ours.string()
    expect(Buffer.from(ours.string()).toString('base64url')).toBe(jwk.x)
    const signature = sign(null, Buffer.from('hello'), privateKey)
    expect(verify(null, Buffer.from('hello'), createPublicKey(privateKey), signature)).toBe(true)
  })
})

function gcd(a, b) {
  while (b) [a, b] = [b, a % b]
  return a
}
