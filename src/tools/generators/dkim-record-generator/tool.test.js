import { describe, expect, it } from 'vitest'
import { base64ToBytes } from '#lib/binary/base64.js'
import { readPem } from '#lib/crypto/keys.js'
import { dkimRecord, generateKeyPair } from './tool.js'

const algorithm = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }

describe('generateKeyPair', () => {
  it('makes a public key for the record and a private key that signs for it', async () => {
    const { publicKey, privateKey } = await generateKeyPair('1024')
    expect(publicKey).toMatch(/^MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQ[A-Za-z0-9+/]+IDAQAB$/)
    expect(privateKey).toMatch(/^-----BEGIN PRIVATE KEY-----\n[\s\S]+\n-----END PRIVATE KEY-----$/)
    expect(privateKey.split('\n').every((line) => line.length <= 64)).toBe(true)

    // What the private key signs, the published key verifies.
    const [{ label, bytes }] = readPem(privateKey)
    expect(label).toBe('PRIVATE KEY')
    const signing = await crypto.subtle.importKey('pkcs8', bytes, algorithm, false, ['sign'])
    const checking = await crypto.subtle.importKey(
      'spki',
      base64ToBytes(publicKey),
      algorithm,
      true,
      ['verify'],
    )
    expect(checking.algorithm.modulusLength).toBe(1024)
    const message = new TextEncoder().encode('from:ada@example.com')
    const signature = await crypto.subtle.sign(algorithm, signing, message)
    expect(await crypto.subtle.verify(algorithm, checking, signature, message)).toBe(true)
  })

  it('makes a new pair every time, of the size asked for', async () => {
    const [first, second] = await Promise.all([generateKeyPair('2048'), generateKeyPair('2048')])
    expect(first.publicKey).not.toBe(second.publicKey)
    // A 2048-bit public key is 294 bytes: 392 characters of Base64.
    expect(first.publicKey).toHaveLength(392)
    expect(first.publicKey).toMatch(/^MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA/)
  })
})

describe('dkimRecord', () => {
  const publicKey = 'MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQDemo'

  it('names the record after the selector and the domain', () => {
    expect(dkimRecord({ domain: 'example.com', selector: 'mail', publicKey })).toEqual({
      name: 'mail._domainkey.example.com',
      value: `v=DKIM1; k=rsa; p=${publicKey}`,
      quoted: `"v=DKIM1; k=rsa; p=${publicKey}"`,
    })
    expect(
      dkimRecord({ domain: ' Mail.Example.COM. ', selector: ' S2026.EU ', publicKey }).name,
    ).toBe('s2026.eu._domainkey.mail.example.com')
  })

  it('cuts a long value into strings of at most 255 characters', () => {
    const long = 'A'.repeat(392)
    const { value, quoted } = dkimRecord({
      domain: 'example.com',
      selector: 'mail',
      publicKey: long,
    })
    expect(value).toHaveLength(410)
    const parts = quoted.match(/"[^"]*"/g)
    expect(parts.map((part) => part.length - 2)).toEqual([255, 155])
    expect(parts.map((part) => part.slice(1, -1)).join('')).toBe(value)
    expect(quoted).toBe(parts.join(' '))
  })

  it('explains a wrong domain or selector', () => {
    for (const domain of ['', 'example', 'exa mple.com', 'https://example.com', '-a.com']) {
      expect(() => dkimRecord({ domain, selector: 'mail', publicKey })).toThrow(
        'The domain does not look right. It looks like example.com.',
      )
    }
    for (const selector of ['', 'my selector', 'mail_1', '-mail', 'mail-', 'a..b', '.a', 'a.']) {
      expect(() => dkimRecord({ domain: 'example.com', selector, publicKey })).toThrow(
        'A selector is made of letters, digits and hyphens',
      )
    }
  })
})
