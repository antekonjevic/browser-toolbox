import { Buffer } from 'node:buffer'
import { createPrivateKey, createPublicKey, generateKeyPairSync } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import {
  RSA_SIZES,
  generateRsaPem,
  jwkToPem,
  pemToJwk,
  readPem,
  readPrivateKey,
  writePem,
} from './keys.js'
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

describe('SEC 1 EC keys', () => {
  it.each(['EC P-256', 'EC P-384', 'EC P-521'])('are read too: %s', async (name) => {
    const { privateKey } = pairs[name]
    const pem = privateKey.export({ type: 'sec1', format: 'pem' })
    expect(pem).toMatch(/^-----BEGIN EC PRIVATE KEY-----/)
    expect(sorted(await pemToJwk(pem))).toEqual(sorted(privateKey.export({ format: 'jwk' })))
  })

  it('are refused when they leave their curve out', async () => {
    // SEQUENCE { INTEGER 1, OCTET STRING of 32 bytes }
    const bare = Uint8Array.from([0x30, 0x25, 0x02, 0x01, 0x01, 0x04, 0x20, ...new Uint8Array(32)])
    await expect(pemToJwk(writePem('EC PRIVATE KEY', bare))).rejects.toThrow(
      'This EC key does not say which curve it is on.',
    )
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

  // A P-256 public key whose point is moved off the curve.
  const spki = pairs['EC P-256'].publicKey.export({ type: 'spki', format: 'der' })
  const brokenPoint = Uint8Array.from(spki)
  brokenPoint[spki.length - 1] ^= 1

  it.each([
    ['a key with a broken point', writePem('PUBLIC KEY', brokenPoint), /could not be read/],
    ['no PEM at all', 'hello', /No PEM key found/],
    ['a certificate', writePem('CERTIFICATE', new Uint8Array(4)), /not a key this tool reads/],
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

describe('readPrivateKey', () => {
  const rsa = pairs['RSA 2048'].privateKey
  const ec = pairs['EC P-384'].privateKey

  /** The key Web Crypto makes of what was read, as a JWK. */
  const imported = async (pem, usage = 'sign') => {
    const { bytes, algorithm } = readPrivateKey(pem)
    const key = await crypto.subtle.importKey('pkcs8', bytes, algorithm, true, [usage])
    return sorted(await crypto.subtle.exportKey('jwk', key))
  }
  const jwk = (key) => expect.objectContaining(key.export({ format: 'jwk' }))

  it('gives a PKCS #8 key as it is, with its algorithm', async () => {
    const pem = rsa.export({ type: 'pkcs8', format: 'pem' })
    const { bytes, algorithm } = readPrivateKey(pem)
    expect(algorithm).toEqual({ name: 'RSA-PSS', hash: 'SHA-256' })
    expect(Buffer.from(bytes)).toEqual(rsa.export({ type: 'pkcs8', format: 'der' }))
    expect(readPrivateKey(ec.export({ type: 'pkcs8', format: 'pem' })).algorithm).toEqual({
      name: 'ECDSA',
      namedCurve: 'P-384',
    })
    expect(
      readPrivateKey(pairs.Ed25519.privateKey.export({ type: 'pkcs8', format: 'pem' })).algorithm,
    ).toEqual({ name: 'Ed25519' })
  })

  it('wraps a PKCS #1 RSA key in PKCS #8', async () => {
    expect(await imported(rsa.export({ type: 'pkcs1', format: 'pem' }))).toEqual(jwk(rsa))
  })

  it.each(['EC P-256', 'EC P-384', 'EC P-521'])('wraps a SEC 1 key: %s', async (name) => {
    const key = pairs[name].privateKey
    const pem = key.export({ type: 'sec1', format: 'pem' })
    expect(readPrivateKey(pem).algorithm).toEqual({ name: 'ECDSA', namedCurve: name.slice(3) })
    expect(await imported(pem)).toEqual(jwk(key))
  })

  it('picks the private key out of several blocks', () => {
    const both = `${pairs['EC P-256'].publicKey.export({ type: 'spki', format: 'pem' })}\n${ec.export({ type: 'pkcs8', format: 'pem' })}`
    expect(readPrivateKey(both).algorithm.namedCurve).toBe('P-384')
  })

  // SEQUENCE { INTEGER 1, OCTET STRING of 32 bytes }: a SEC 1 key that leaves its curve out.
  const noCurve = Uint8Array.from([0x30, 0x25, 0x02, 0x01, 0x01, 0x04, 0x20, ...new Uint8Array(32)])

  it.each([
    [
      'a public key',
      rsa.export({ type: 'pkcs1', format: 'pem' }).replaceAll('PRIVATE', 'PUBLIC'),
      'This is a public key, not a private key.',
    ],
    [
      'a certificate',
      writePem('CERTIFICATE', new Uint8Array(4)),
      'This is a certificate, not a private key.',
    ],
    [
      'a key under a password',
      writePem('ENCRYPTED PRIVATE KEY', new Uint8Array(4)),
      'This key is protected by a password.',
    ],
    [
      'a SEC 1 key without its curve',
      writePem('EC PRIVATE KEY', noCurve),
      'This EC key does not say which curve it is on.',
    ],
    [
      'a SEC 1 key on a curve browsers do not have',
      generateKeyPairSync('ec', { namedCurve: 'secp256k1' }).privateKey.export({
        type: 'sec1',
        format: 'pem',
      }),
      'This EC key uses a curve browsers do not support.',
    ],
    [
      'another kind of private key',
      writePem('OPENSSH PRIVATE KEY', noCurve),
      '\u{201c}OPENSSH PRIVATE KEY\u{201d} is not a key this tool reads.',
    ],
    ['no PEM at all', 'hello', 'No PEM key found.'],
  ])('refuses %s', (_, pem, message) => {
    expect(() => readPrivateKey(pem)).toThrow(ToolError)
    expect(() => readPrivateKey(pem)).toThrow(message)
  })
})

describe('generateRsaPem', () => {
  it.each([false, true])(
    'makes a pair another implementation reads (PKCS #1: %s)',
    async (pkcs1) => {
      const { privateKey, publicKey } = await generateRsaPem(2048, pkcs1)
      const label = pkcs1 ? 'RSA PRIVATE KEY' : 'PRIVATE KEY'
      expect(privateKey.split('\n')[0]).toBe(`-----BEGIN ${label}-----`)
      expect(privateKey.split('\n').at(-1)).toBe(`-----END ${label}-----`)
      expect(publicKey.split('\n')[0]).toBe('-----BEGIN PUBLIC KEY-----')
      expect(
        privateKey
          .split('\n')
          .slice(1, -2)
          .every((line) => line.length === 64),
      ).toBe(true)

      const key = createPrivateKey(privateKey)
      expect(key.asymmetricKeyType).toBe('rsa')
      expect(key.asymmetricKeyDetails.modulusLength).toBe(2048)
      expect(key.asymmetricKeyDetails.publicExponent).toBe(65537n)
      // The public key is the one that belongs to the private key.
      const derived = createPublicKey(key).export({ type: 'spki', format: 'pem' }).trim()
      expect(publicKey).toBe(derived)
    },
  )

  it('makes another key every time', async () => {
    const first = await generateRsaPem(2048)
    const second = await generateRsaPem(2048)
    expect(second.publicKey).not.toBe(first.publicKey)
  })

  it('refuses sizes it does not offer', async () => {
    expect(RSA_SIZES).toEqual([2048, 3072, 4096])
    await expect(generateRsaPem(1024)).rejects.toThrow(
      'An RSA key has 2048, 3072 or 4096 bits here.',
    )
  })
})
