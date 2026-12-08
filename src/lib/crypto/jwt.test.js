import { describe, expect, it } from 'vitest'
import { bytesToBase64 } from '#lib/binary/base64.js'
import { decodeJwt } from './jwt.js'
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
