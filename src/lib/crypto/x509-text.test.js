import { describe, expect, it } from 'vitest'
import { readAsn1Input } from '#lib/serialization/asn1.js'
import { decodeCertificate, decodeCsr } from './x509.js'
import { certificatesText, requestsText } from './x509-text.js'
import * as pem from './x509.fixtures.js'

const der = (text) => readAsn1Input(text)[0].bytes
const certificate = (name) => decodeCertificate(der(pem[name]))
const request = (name) => decodeCsr(der(pem[name]))
const NOW = new Date('2026-12-10T12:00:00Z')

function changed(bytes, from, to) {
  const at = String.fromCharCode(...bytes).indexOf(from)
  const copy = bytes.slice()
  copy.set(
    Uint8Array.from(to, (char) => char.charCodeAt(0)),
    at,
  )
  return copy
}
const line = (text, label) => text.split('\n').find((one) => one.startsWith(`${label}: `))

describe('certificatesText', () => {
  it('writes a chain out, and checks each signature against the others', async () => {
    const text = await certificatesText([certificate('leaf'), certificate('root')], NOW)
    expect(text).toBe(
      [
        'Certificate 1 of 2',
        'Subject: C=HR, ST=Zagreb, L=Zagreb, O=Example\\, Inc., OU=Web+UID=web1, CN=www.example.com, emailAddress=admin@example.com',
        'Issuer: C=HR, O=Toolbox Test, CN=Toolbox Test Root CA',
        'Valid from: 2026-12-01 00:00:00 UTC',
        'Valid until: 2027-03-01 00:00:00 UTC',
        'Status: valid now (expires in 80 days)',
        'Serial number: D1:E2:F3:A4:B5:C6:D7',
        'Version: 3',
        'Public key: EC, curve P-256 (256 bits)',
        'Signature algorithm: RSA with SHA-256',
        'Signature check: valid: made with the key of certificate 2',
        'Basic constraints (critical): not a certificate authority',
        'Key usage (critical): digital signature, key encipherment, decipher only',
        'Extended key usage: TLS server (serverAuth), TLS client (clientAuth), code signing, 1.2.3.4.5.6',
        'Subject alternative names:',
        '  DNS: www.example.com',
        '  DNS: *.example.com',
        '  IP: 192.0.2.10',
        '  IP: 2001:db8::1',
        '  Email: admin@example.com',
        '  URI: https://example.com/id',
        '  Directory: O=Directory Org, CN=Directory Name',
        '  Other name (type 0): 14 bytes',
        '  Other name (type 8): 3 bytes',
        'Issuer alternative names: DNS: ca.example.com',
        'Subject key identifier: 2E:4A:BE:5B:56:20:0D:3F:F9:84:9D:7E:69:BA:F4:48:3B:D8:F7:C9',
        'Authority key identifier: 03:01:3C:AA:8D:72:0E:34:C4:C5:7C:DB:5A:E1:36:6B:1D:D8:29:60',
        'Authority information access:',
        '  OCSP: http://ocsp.example.com',
        '  CA issuers: http://ca.example.com/root.crt',
        '  1.2.3.4.9: http://other.example.com',
        'CRL distribution points:',
        '  http://crl.example.com/root.crl',
        '  http://crl2.example.com/root.crl',
        'Certificate policies:',
        '  2.23.140.1.2.1 (domainValidated)',
        '  1.2.3.4.5',
        'TLS feature: OCSP must-staple (status_request), status_request_v2, feature 7',
        'Signed certificate timestamps: 2 from Certificate Transparency logs',
        '1.2.3.4.5.6.7 (critical): 5 bytes',
        'SHA-256 fingerprint: 0D:7A:0D:5B:64:40:71:04:D6:0F:9F:60:BB:49:7E:CB:69:32:0E:7F:A9:5F:FB:A5:69:93:EB:FE:98:9F:BB:F8',
        'SHA-1 fingerprint: C6:FE:2F:0E:15:5F:4D:1E:EA:EC:34:55:EB:59:B5:3E:73:21:3F:A5',
        'Public key SHA-256: 81:36:35:81:F7:3A:34:50:4B:83:66:03:69:6D:F6:1F:DE:2F:91:83:E9:31:83:6D:39:8D:C0:DA:1C:AC:A3:96',
        '',
        'Certificate 2 of 2',
        'Subject: C=HR, O=Toolbox Test, CN=Toolbox Test Root CA',
        'Issuer: C=HR, O=Toolbox Test, CN=Toolbox Test Root CA',
        'Valid from: 2026-01-01 00:00:00 UTC',
        'Valid until: 2036-01-01 00:00:00 UTC',
        'Status: valid now (expires in 3,308 days)',
        'Serial number: 02:9B:FF:18:F5:36:19:65:C9:1D:65:6F:38:2C:EB:B5:FB:E7:AF:3C',
        'Version: 3',
        'Public key: RSA, 2,048 bits (public exponent 65537)',
        'Signature algorithm: RSA with SHA-256',
        'Signature check: valid: made with the key of this certificate itself (self-signed)',
        'Subject key identifier: 03:01:3C:AA:8D:72:0E:34:C4:C5:7C:DB:5A:E1:36:6B:1D:D8:29:60',
        'Basic constraints (critical): certificate authority, with at most 1 more below it in a chain',
        'Key usage (critical): certificate signing, CRL signing',
        'SHA-256 fingerprint: F4:92:A2:B1:00:36:74:1A:AC:07:77:4C:78:27:CC:41:C6:E0:BC:1B:5A:4F:75:9A:21:AC:9A:D4:33:E1:56:77',
        'SHA-1 fingerprint: 5C:1E:23:E3:6E:26:89:A8:84:48:5F:07:0E:5F:9D:BD:14:28:7D:8D',
        'Public key SHA-256: 1D:65:4D:EC:13:E9:B6:9F:DE:6A:2A:EE:FE:85:B2:B0:35:15:B5:5F:F9:C6:C2:FF:BE:29:1C:A8:C0:B8:5A:D3',
      ].join('\n'),
    )
  })

  it('says when a certificate counts', async () => {
    const status = async (name, now) =>
      line(await certificatesText([certificate(name)], new Date(now)), 'Status')
    expect(await status('old', NOW)).toBe('Status: expired 2,169 days ago')
    expect(await status('future', NOW)).toBe('Status: not valid yet (starts in 8,223 days)')
    expect(await status('leaf', '2027-02-27T00:00:00Z')).toBe(
      'Status: valid now (expires in 2 days)',
    )
    // Nearer than two days: in hours and minutes.
    expect(await status('leaf', '2027-02-28T19:00:00Z')).toBe(
      'Status: valid now (expires in 5 hours)',
    )
    expect(await status('leaf', '2027-03-01T00:20:00Z')).toBe('Status: expired 20 minutes ago')
    expect(await status('leaf', '2026-11-30T12:00:00Z')).toBe(
      'Status: not valid yet (starts in 12 hours)',
    )
    expect(await status('leaf', '2026-12-01T00:00:00Z')).toBe(
      'Status: valid now (expires in 90 days)',
    )
  })

  it('says what the signature check found', async () => {
    const check = async (...certificates) =>
      line(await certificatesText(certificates, NOW), 'Signature check')
    expect(await check(certificate('leaf'))).toBe(
      'Signature check: not checked: the certificate of the issuer is not in the input',
    )
    expect(await check(certificate('pss'))).toBe(
      'Signature check: not checked: this page cannot check this kind of signature',
    )
    const forged = decodeCertificate(changed(der(pem.p384), '270601000000Z', '280601000000Z'))
    expect(await check(forged)).toBe(
      'Signature check: NOT VALID: it was not made with the key of this certificate itself (self-signed)',
    )
    const other = decodeCertificate(changed(der(pem.leaf), 'www.example.com', 'web.example.com'))
    expect(await check(other, certificate('root'))).toBe(
      'Signature check: NOT VALID: it was not made with the key of certificate 2',
    )
  })

  it('writes a certificate without names or extensions', async () => {
    const text = await certificatesText([certificate('noname')], NOW)
    expect(text.split('\n').slice(0, 2)).toEqual(['Subject: (empty)', 'Issuer: (empty)'])
    expect(line(text, 'Subject alternative names (critical)')).toBe(
      'Subject alternative names (critical): DNS: noname.example',
    )
    const v1 = await certificatesText([certificate('v1')], NOW)
    expect(v1.split('\n')).toHaveLength(13)
    expect(line(v1, 'Version')).toBe('Version: 1')
  })
})

describe('requestsText', () => {
  it('writes a request out', async () => {
    expect(await requestsText([request('requestRsa')])).toBe(
      [
        'Subject: C=HR, O=Example, CN=example.com',
        'Public key: RSA, 2,048 bits (public exponent 65537)',
        'Signature algorithm: RSA with SHA-256',
        'Signature check: valid: made with the key of this request',
        'Asks for: Subject alternative names:',
        '  DNS: example.com',
        '  DNS: www.example.com',
        '  IP: 192.0.2.1',
        'Asks for: Key usage (critical): digital signature',
        'Asks for: Extended key usage: TLS server (serverAuth)',
        'Attribute challengePassword: secret123',
        'Attribute unstructuredName: An unstructured name',
        'Public key SHA-256: DF:12:62:9F:24:DB:1A:C9:8C:5C:1E:0A:2E:84:C6:81:39:2B:A1:50:14:FD:6C:8D:94:36:A7:2E:9F:19:D7:B1',
      ].join('\n'),
    )
  })

  it('numbers several requests, and says what the signature check found', async () => {
    const forged = decodeCsr(changed(der(pem.requestRsa), 'example.com', 'example.org'))
    const text = await requestsText([request('requestNoname'), request('requestPss'), forged])
    const sections = text.split('\n\n')
    expect(sections.map((section) => section.split('\n')[0])).toEqual([
      'Request 1 of 3',
      'Request 2 of 3',
      'Request 3 of 3',
    ])
    expect(sections[0]).toContain('Subject: (empty)\n')
    expect(sections[0]).toContain('Signature check: valid: made with the key of this request')
    expect(sections[1]).toContain(
      'Signature check: not checked: this page cannot check this kind of signature',
    )
    expect(sections[2]).toContain(
      'Signature check: NOT VALID: it was not made with the key of this request',
    )
  })
})
