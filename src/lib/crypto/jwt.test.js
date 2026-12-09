import { Buffer } from 'node:buffer'
import { constants, createHmac, generateKeyPairSync, sign, verify } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { bytesToBase64 } from '#lib/binary/base64.js'
import { JWT_ALGORITHMS, decodeJwt, signJwt, usesSecret } from './jwt.js'
import { writePem } from './keys.js'
import { ToolError } from '#toolkit/tool-error.js'

const b64url = (text) => bytesToBase64(new TextEncoder().encode(text), { urlSafe: true })

// Signed with HMAC-SHA256 and the secret "toolbox-example-secret" (Node crypto).
const TOKEN =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkFkYSBMb3ZlbGFjZSIsImFkbWluIjp0cnVlLCJpYXQiOjE3NjUxNTIwMDAsImV4cCI6MjA4Mjc1ODQwMH0.YqlG2WKFXTOBGFUAatLAQq-qILUDf3f9y5rsxcXdDpM'

describe('decodeJwt', () => {
  it('decodes header and payload, and keeps the signature', () => {
    expect(decodeJwt(TOKEN)).toEqual({
      header: { alg: 'HS256', typ: 'JWT' },
      payload: {
        sub: '1234567890',
        name: 'Ada Lovelace',
        admin: true,
        iat: 1765152000,
        exp: 2082758400,
      },
      payloadText: expect.stringContaining('"name":"Ada Lovelace"'),
      signature: 'YqlG2WKFXTOBGFUAatLAQq-qILUDf3f9y5rsxcXdDpM',
    })
  })

  it('ignores whitespace and a Bearer prefix', () => {
    expect(decodeJwt(`  Bearer ${TOKEN}\n`).header.alg).toBe('HS256')
  })

  it('reads unsigned tokens and payloads that are not JSON', () => {
    const token = `${b64url('{"alg":"none"}')}.${b64url('hello é')}.`
    expect(decodeJwt(token)).toMatchObject({
      header: { alg: 'none' },
      payload: null,
      payloadText: 'hello é',
      signature: '',
    })
  })

  it.each([
    ['an encrypted token', 'a.b.c.d.e', /encrypted token \(JWE\)/],
    ['two parts', 'a.b', /three parts separated by dots; this has 2/],
    ['other characters', 'a+.b.c', /letters, digits, - and _/],
    ['a header that is not base64url', 'a.b.c', /header is not valid base64url/],
    // The single byte ff, which is not UTF-8.
    ['a header that is not UTF-8', '_w.e30.', /header is not valid base64url text/],
    ['a header that is not JSON', `${b64url('nope')}.e30.`, /header is not a JSON object/],
    ['a header that is an array', `${b64url('[]')}.e30.`, /header is not a JSON object/],
    ['a header that is null', `${b64url('null')}.e30.`, /header is not a JSON object/],
    ['a payload that is not base64url', `${b64url('{}')}.a.`, /payload is not valid base64url/],
  ])('rejects %s', (_, token, message) => {
    expect(() => decodeJwt(token)).toThrow(ToolError)
    expect(() => decodeJwt(token)).toThrow(message)
  })
})

describe('signJwt', () => {
  const payload = { sub: '1234567890', name: 'Ada Lovelace', iat: 1765152000 }
  const secret = new TextEncoder().encode('toolbox-example-secret')
  const rsa = generateKeyPairSync('rsa', { modulusLength: 2048 })
  const curves = {
    256: generateKeyPairSync('ec', { namedCurve: 'P-256' }),
    384: generateKeyPairSync('ec', { namedCurve: 'P-384' }),
    512: generateKeyPairSync('ec', { namedCurve: 'P-521' }),
  }
  const pem = ({ privateKey }, type = 'pkcs8') => privateKey.export({ type, format: 'pem' })
  const pieces = (token) => {
    const [header, body, signature] = token.split('.')
    return {
      data: Buffer.from(`${header}.${body}`),
      signature: Buffer.from(signature, 'base64url'),
      header: JSON.parse(Buffer.from(header, 'base64url').toString()),
      payload: JSON.parse(Buffer.from(body, 'base64url').toString()),
    }
  }

  it('lists the algorithms it signs with', () => {
    expect(JWT_ALGORITHMS.map(({ value }) => value)).toEqual([
      'HS256',
      'HS384',
      'HS512',
      'RS256',
      'RS384',
      'RS512',
      'PS256',
      'PS384',
      'PS512',
      'ES256',
      'ES384',
      'ES512',
      'EdDSA',
      'Ed25519',
    ])
    expect(JWT_ALGORITHMS[0].label).toMatch(/^HS256: /)
    expect(usesSecret('HS512')).toBe(true)
    expect(usesSecret('RS256')).toBe(false)
  })

  it('writes the header, with extra members after alg and typ', async () => {
    const token = await signJwt({ algorithm: 'HS256', payload, secret, header: { kid: 'key-1' } })
    expect(token).toMatch(/^[\w-]+\.[\w-]+\.[\w-]+$/)
    expect(pieces(token).header).toEqual({ alg: 'HS256', typ: 'JWT', kid: 'key-1' })
    expect(Object.keys(pieces(token).header)).toEqual(['alg', 'typ', 'kid'])
    expect(pieces(token).payload).toEqual(payload)
    expect(decodeJwt(token).payload).toEqual(payload)
  })

  it.each(['256', '384', '512'])('signs HS%s as Node does', async (bits) => {
    const { data, signature } = pieces(await signJwt({ algorithm: `HS${bits}`, payload, secret }))
    expect(signature).toEqual(createHmac(`sha${bits}`, secret).update(data).digest())
  })

  it.each(['256', '384', '512'])('signs RS%s and PS%s so that Node accepts it', async (bits) => {
    for (const type of ['pkcs8', 'pkcs1']) {
      const rs = pieces(await signJwt({ algorithm: `RS${bits}`, payload, key: pem(rsa, type) }))
      expect(verify(`sha${bits}`, rs.data, rsa.publicKey, rs.signature)).toBe(true)
      const ps = pieces(await signJwt({ algorithm: `PS${bits}`, payload, key: pem(rsa, type) }))
      const pss = {
        key: rsa.publicKey,
        padding: constants.RSA_PKCS1_PSS_PADDING,
        saltLength: bits / 8,
      }
      expect(verify(`sha${bits}`, ps.data, pss, ps.signature)).toBe(true)
    }
  })

  it.each(['256', '384', '512'])('signs ES%s so that Node accepts it', async (bits) => {
    for (const type of ['pkcs8', 'sec1']) {
      const token = await signJwt({ algorithm: `ES${bits}`, payload, key: pem(curves[bits], type) })
      const { data, signature } = pieces(token)
      // r and s side by side, each as long as the curve.
      expect(signature).toHaveLength({ 256: 64, 384: 96, 512: 132 }[bits])
      const key = { key: curves[bits].publicKey, dsaEncoding: 'ieee-p1363' }
      expect(verify(`sha${bits}`, data, key, signature)).toBe(true)
    }
  })

  it.each(['EdDSA', 'Ed25519'])('signs %s as Node does, under that name', async (algorithm) => {
    const ed = generateKeyPairSync('ed25519')
    const { data, signature, header } = pieces(await signJwt({ algorithm, payload, key: pem(ed) }))
    expect(header).toEqual({ alg: algorithm, typ: 'JWT' })
    // The same key and text always give the same Ed25519 signature.
    expect(signature).toEqual(sign(null, data, ed.privateKey))
    expect(verify(null, data, ed.publicKey, signature)).toBe(true)
  })

  it.each([
    ['EdDSA', () => pem(rsa), 'EdDSA signs with an Ed25519 key; this is an RSA key.'],
    ['Ed25519', () => pem(curves[256]), 'Ed25519 signs with an Ed25519 key; this is an EC key.'],
    ['RS256', () => pem(curves[256]), 'RS256 signs with an RSA key; this is an EC key.'],
    ['PS384', () => pem(curves[384]), 'PS384 signs with an RSA key; this is an EC key.'],
    ['ES256', () => pem(rsa), 'ES256 signs with an EC key; this is an RSA key.'],
    [
      'ES256',
      () => pem(generateKeyPairSync('ed25519')),
      'ES256 signs with an EC key; this is an Ed25519 key.',
    ],
    [
      'RS256',
      () => pem(generateKeyPairSync('x25519')),
      'RS256 signs with an RSA key; this is an X25519 key.',
    ],
    [
      'ES256',
      () => pem(curves[384]),
      'ES256 needs a key on the curve P-256; this key is on P-384.',
    ],
    [
      'ES512',
      () => pem(curves[256]),
      'ES512 needs a key on the curve P-521; this key is on P-256.',
    ],
    [
      'RS256',
      // Well-formed on the outside, but not an RSA key inside.
      () => writePem('RSA PRIVATE KEY', Uint8Array.from([0x30, 0x03, 0x02, 0x01, 0x00])),
      'This key could not be read.',
    ],
    ['RS256', () => 'not a key', 'No PEM key found.'],
  ])('refuses %s with the wrong key', async (algorithm, key, message) => {
    const signing = signJwt({ algorithm, payload, key: key() })
    await expect(signing).rejects.toThrow(ToolError)
    await expect(signJwt({ algorithm, payload, key: key() })).rejects.toThrow(message)
  })
})
