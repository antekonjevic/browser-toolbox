import { createPrivateKey, createPublicKey, generateKeyPairSync } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { jwkToPem, pemToJwk, readPem, writePem } from './keys.js'
import { ToolError } from '#toolkit/tool-error.js'

// Node's own key handling is the reference: its JWK export must match ours.
const pairs = {
  'RSA 2048': generateKeyPairSync('rsa', { modulusLength: 2048 }),
  'EC P-256': generateKeyPairSync('ec', { namedCurve: 'P-256' }),
  'EC P-384': generateKeyPairSync('ec', { namedCurve: 'P-384' }),
  'EC P-521': generateKeyPairSync('ec', { namedCurve: 'P-521' }),
  Ed25519: generateKeyPairSync('ed25519'),
  X25519: generateKeyPairSync('x25519'),
}

const sorted = (object) => Object.fromEntries(Object.entries(object).sort())

describe.each(Object.entries(pairs))('%s', (_, { publicKey, privateKey }) => {
  const publicPem = publicKey.export({ type: 'spki', format: 'pem' })
  const privatePem = privateKey.export({ type: 'pkcs8', format: 'pem' })

  it('reads PEM as Node does', async () => {
    expect(sorted(await pemToJwk(publicPem))).toEqual(sorted(publicKey.export({ format: 'jwk' })))
    expect(sorted(await pemToJwk(privatePem))).toEqual(sorted(privateKey.export({ format: 'jwk' })))
  })

  it('writes PEM that Node reads back as the same key', async () => {
    const jwk = publicKey.export({ format: 'jwk' })
    const pem = await jwkToPem(
      JSON.stringify({ ...jwk, alg: 'X', use: 'sig', key_ops: ['verify'] }),
    )
    expect(pem).toMatch(/^-----BEGIN PUBLIC KEY-----\n/)
    expect(createPublicKey(pem).export({ format: 'jwk' })).toEqual(jwk)

    const privateJwk = privateKey.export({ format: 'jwk' })
    const privatePemOut = await jwkToPem(JSON.stringify(privateJwk))
    expect(privatePemOut).toMatch(/^-----BEGIN PRIVATE KEY-----\n/)
    expect(createPrivateKey(privatePemOut).export({ format: 'jwk' })).toEqual(privateJwk)
  })
})

describe('PKCS #1 RSA keys', () => {
  const { publicKey, privateKey } = pairs['RSA 2048']
  it('are read too', async () => {
    const pub = publicKey.export({ type: 'pkcs1', format: 'pem' })
    const priv = privateKey.export({ type: 'pkcs1', format: 'pem' })
    expect(sorted(await pemToJwk(pub))).toEqual(sorted(publicKey.export({ format: 'jwk' })))
    expect(sorted(await pemToJwk(priv))).toEqual(sorted(privateKey.export({ format: 'jwk' })))
  })
})

describe('several keys', () => {
  it('become a JWK Set, and back', async () => {
    const a = pairs['EC P-256'].publicKey
    const b = pairs.Ed25519.publicKey
    const pem = [a, b].map((key) => key.export({ type: 'spki', format: 'pem' })).join('\n')
    const set = await pemToJwk(pem)
    expect(set.keys.map((key) => key.kty)).toEqual(['EC', 'OKP'])
    expect((await jwkToPem(JSON.stringify(set))).match(/BEGIN PUBLIC KEY/g)).toHaveLength(2)
  })
})

describe('PEM helpers', () => {
  it('write 64-character lines', () => {
    const pem = writePem('TEST', new Uint8Array(100))
    expect(pem.split('\n').map((line) => line.length)).toEqual([20, 64, 64, 8, 18])
    expect(readPem(pem)[0]).toEqual({ label: 'TEST', bytes: new Uint8Array(100) })
  })
})

describe('bad input', () => {
  const ec = generateKeyPairSync('ec', { namedCurve: 'secp256k1' })
  const ed448 = generateKeyPairSync('ed448')
  const sec1 = pairs['EC P-256'].privateKey.export({ type: 'sec1', format: 'pem' })

  // A P-256 public key whose point is moved off the curve.
  const spki = pairs['EC P-256'].publicKey.export({ type: 'spki', format: 'der' })
  const brokenPoint = Uint8Array.from(spki)
  brokenPoint[spki.length - 1] ^= 1

  it.each([
    ['a key with a broken point', writePem('PUBLIC KEY', brokenPoint), /could not be read/],
    ['no PEM at all', 'hello', /No PEM key found/],
    ['a certificate', writePem('CERTIFICATE', new Uint8Array(4)), /not a key this tool reads/],
    ['a SEC 1 EC key', sec1, /openssl pkcs8/],
    [
      'an unsupported curve',
      ec.publicKey.export({ type: 'spki', format: 'pem' }),
      /curve browsers do not support/,
    ],
    [
      // An EC key with explicit curve parameters (an empty SEQUENCE) instead of a named curve.
      'explicit curve parameters',
      writePem(
        'PUBLIC KEY',
        Uint8Array.from([
          0x30, 0x11, 0x30, 0x0b, 0x06, 0x07, 0x2a, 0x86, 0x48, 0xce, 0x3d, 0x02, 0x01, 0x30, 0x00,
          0x03, 0x02, 0x00, 0x04,
        ]),
      ),
      /curve browsers do not support/,
    ],
    [
      'Ed448',
      ed448.publicKey.export({ type: 'spki', format: 'pem' }),
      /\(1\.3\.101\.113\) is not one/,
    ],
    [
      'a damaged key',
      writePem('PUBLIC KEY', Uint8Array.from([0x30, 0x10, 0x30, 0x01])),
      /cut short/,
    ],
    [
      'a key under the wrong label',
      writePem('PRIVATE KEY', pairs.Ed25519.publicKey.export({ type: 'spki', format: 'der' })),
      /could not be read/,
    ],
  ])('rejects %s', async (_, pem, message) => {
    await expect(pemToJwk(pem)).rejects.toThrow(ToolError)
    await expect(pemToJwk(pem)).rejects.toThrow(message)
  })

  it.each([
    ['not JSON', '{', /not valid JSON/],
    ['no kty', '{}', /“kty”/],
    ['null', 'null', /“kty”/],
    ['an unsupported kty', '{"kty":"oct","k":"AA"}', /kty “oct”\)/],
    ['an unsupported curve', '{"kty":"EC","crv":"secp256k1"}', /crv “secp256k1”/],
    ['missing members', '{"kty":"EC","crv":"P-256","x":"AA"}', /could not be read/],
  ])('rejects a JWK with %s', async (_, json, message) => {
    await expect(jwkToPem(json)).rejects.toThrow(message)
  })
})
