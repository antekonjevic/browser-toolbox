import { describe, expect, it } from 'vitest'
import { readAsn1Input } from '#lib/serialization/asn1.js'
import { ToolError } from '#toolkit/tool-error.js'
import {
  decodeCertificate,
  decodeCsr,
  nameText,
  nameValue,
  signatureFits,
  signatureName,
} from './x509.js'
import * as pem from './x509.fixtures.js'

const der = (text) => readAsn1Input(text)[0].bytes
const certificate = (name) => decodeCertificate(der(pem[name]))
const request = (name) => decodeCsr(der(pem[name]))
const extension = (decoded, name) => decoded.extensions.find((one) => one.name === name)

/** The bytes with the first place where `from` stands (as text) replaced by `to`. */
function changed(bytes, from, to) {
  const text = String.fromCharCode(...bytes)
  const at = text.indexOf(from)
  expect(at, `${from} is in the bytes`).toBeGreaterThan(-1)
  const copy = bytes.slice()
  copy.set(
    Uint8Array.from(to, (char) => char.charCodeAt(0)),
    at,
  )
  return copy
}

describe('decodeCertificate', () => {
  it('reads who a certificate is for, who made it, and when it counts', () => {
    const leaf = certificate('leaf')
    expect(leaf.version).toBe(3)
    expect(leaf.serial).toBe('D1:E2:F3:A4:B5:C6:D7')
    expect(nameText(leaf.subject)).toBe(
      'C=HR, ST=Zagreb, L=Zagreb, O=Example\\, Inc., OU=Web+UID=web1, CN=www.example.com, emailAddress=admin@example.com',
    )
    expect(nameText(leaf.issuer)).toBe('C=HR, O=Toolbox Test, CN=Toolbox Test Root CA')
    expect(nameValue(leaf.subject, '2.5.4.3')).toBe('www.example.com')
    expect(nameValue(leaf.subject, '2.5.4.99')).toBeUndefined()
    expect(leaf.notBefore.toISOString()).toBe('2026-12-01T00:00:00.000Z')
    expect(leaf.notAfter.toISOString()).toBe('2027-03-01T00:00:00.000Z')
    expect(leaf.key.text).toBe('EC, curve P-256 (256 bits)')
    expect(signatureName(leaf.signatureOid)).toBe('RSA with SHA-256')
    expect(leaf.issuerDer).toBe(certificate('root').subjectDer)
    expect(leaf.issuerDer).not.toBe(leaf.subjectDer)
  })

  it('explains the extensions', () => {
    const leaf = certificate('leaf')
    expect(leaf.extensions.map(({ name, critical, lines }) => [name, critical, lines])).toEqual([
      ['Basic constraints', true, ['not a certificate authority']],
      ['Key usage', true, ['digital signature, key encipherment, decipher only']],
      [
        'Extended key usage',
        false,
        ['TLS server (serverAuth), TLS client (clientAuth), code signing, 1.2.3.4.5.6'],
      ],
      [
        'Subject alternative names',
        false,
        [
          'DNS: www.example.com',
          'DNS: *.example.com',
          'IP: 192.0.2.10',
          'IP: 2001:db8::1',
          'Email: admin@example.com',
          'URI: https://example.com/id',
          'Directory: O=Directory Org, CN=Directory Name',
          'Other name (type 0): 14 bytes',
          'Other name (type 8): 3 bytes',
        ],
      ],
      ['Issuer alternative names', false, ['DNS: ca.example.com']],
      [
        'Subject key identifier',
        false,
        ['2E:4A:BE:5B:56:20:0D:3F:F9:84:9D:7E:69:BA:F4:48:3B:D8:F7:C9'],
      ],
      [
        'Authority key identifier',
        false,
        ['03:01:3C:AA:8D:72:0E:34:C4:C5:7C:DB:5A:E1:36:6B:1D:D8:29:60'],
      ],
      [
        'Authority information access',
        false,
        [
          'OCSP: http://ocsp.example.com',
          'CA issuers: http://ca.example.com/root.crt',
          '1.2.3.4.9: http://other.example.com',
        ],
      ],
      [
        'CRL distribution points',
        false,
        ['http://crl.example.com/root.crl', 'http://crl2.example.com/root.crl'],
      ],
      ['Certificate policies', false, ['2.23.140.1.2.1 (domainValidated)', '1.2.3.4.5']],
      ['TLS feature', false, ['OCSP must-staple (status_request), status_request_v2, feature 7']],
      ['Signed certificate timestamps', false, ['2 from Certificate Transparency logs']],
      ['1.2.3.4.5.6.7', true, ['5 bytes']],
    ])
  })

  it('reads an authority, and how long a chain under it may be', () => {
    const root = certificate('root')
    expect(root.subjectDer).toBe(root.issuerDer)
    expect(extension(root, 'Basic constraints').lines).toEqual([
      'certificate authority, with at most 1 more below it in a chain',
    ])
    expect(extension(root, 'Key usage').lines).toEqual(['certificate signing, CRL signing'])
    expect(extension(certificate('ed25519'), 'Basic constraints').lines).toEqual([
      'certificate authority',
    ])
  })

  it('reads extensions that hold little, or that are damaged', () => {
    const odd = certificate('odd')
    expect(Object.fromEntries(odd.extensions.map(({ name, lines }) => [name, lines]))).toEqual({
      'Authority key identifier': ['given by issuer name and serial number'],
      'CRL distribution points': ['present, without an address'],
      'Key usage': ['none'],
      'Extended key usage': ['2 bytes that could not be read'],
      'Subject alternative names': ['IP: 01:02:03:04:05'],
    })
  })

  it('reads version 1, empty names, and years written with four digits', () => {
    const v1 = certificate('v1')
    expect([v1.version, v1.extensions]).toEqual([1, []])
    expect(nameText(v1.subject)).toBe('CN=v1.example')
    const noname = certificate('noname')
    expect([nameText(noname.subject), nameText(noname.issuer)]).toEqual(['', ''])
    expect(extension(noname, 'Subject alternative names').critical).toBe(true)
    const future = certificate('future')
    expect(future.notBefore.toISOString()).toBe('2049-06-15T12:00:00.000Z')
    expect(future.notAfter.toISOString()).toBe('2060-01-01T00:00:00.000Z')
  })

  it.each([
    ['root', 'RSA, 2,048 bits (public exponent 65537)', 'RSA with SHA-256'],
    ['rsa384', 'RSA, 2,048 bits (public exponent 65537)', 'RSA with SHA-384'],
    ['rsa512', 'RSA, 3,072 bits (public exponent 65537)', 'RSA with SHA-512'],
    [
      'sha1',
      'RSA, 2,048 bits (public exponent 65537)',
      'RSA with SHA-1 (weak: no longer accepted)',
    ],
    ['md5', 'RSA, 2,048 bits (public exponent 65537)', 'RSA with MD5 (broken: not safe)'],
    ['pss', 'RSA, 2,048 bits (public exponent 65537)', 'RSASSA-PSS'],
    ['p256sha512', 'EC, curve P-256 (256 bits)', 'ECDSA with SHA-512'],
    ['p384', 'EC, curve P-384 (384 bits)', 'ECDSA with SHA-384'],
    ['p521', 'EC, curve P-521 (521 bits)', 'ECDSA with SHA-512'],
    ['ecsha1', 'EC, curve P-256 (256 bits)', 'ECDSA with SHA-1 (weak: no longer accepted)'],
    ['k256', 'EC, curve 1.3.132.0.10 (secp256k1)', 'ECDSA with SHA-256'],
    ['ed25519', 'Ed25519', 'Ed25519'],
    ['ed448', 'Ed448', 'Ed448'],
  ])('names the key and the signature of %s', (name, key, signature) => {
    const decoded = certificate(name)
    expect(decoded.key.text).toBe(key)
    expect(signatureName(decoded.signatureOid)).toBe(signature)
  })

  it('names algorithms it does not know by their numbers', () => {
    expect(signatureName('1.2.3.4')).toBe('1.2.3.4')
    expect(signatureName('1.2.840.10040.4.3')).toBe('1.2.840.10040.4.3 (dsaWithSHA1)')
    // A key of an algorithm without a name: the object identifier of the key is changed.
    const bytes = der(pem.ed25519)
    const other = changed(bytes, '\x06\x03\x2b\x65\x70\x03', '\x06\x03\x2b\x65\x05\x03')
    expect(decodeCertificate(other).key.text).toBe('1.3.101.5')
    // The same for a part of a name.
    const renamed = changed(bytes, '\x06\x03\x55\x04\x03', '\x06\x03\x55\x04\x63')
    expect(nameText(decodeCertificate(renamed).issuer)).toBe('2.5.4.99=ed25519.example')
  })

  it.each([
    ['a request', () => der(pem.requestRsa)],
    ['a request without attributes', () => der(pem.requestEd)],
    ['a certificate that is cut short', () => der(pem.leaf).subarray(0, 300)],
    [
      'a certificate with a month 13',
      () => changed(der(pem.leaf), '261201000000Z', '261301000000Z'),
    ],
    ['bytes that are no ASN.1', () => Uint8Array.of(1, 2, 3, 4)],
    ['one number', () => Uint8Array.of(2, 1, 5)],
  ])('refuses %s', (_, bytes) => {
    expect(() => decodeCertificate(bytes())).toThrow(ToolError)
    expect(() => decodeCertificate(bytes())).toThrow('This could not be read as a certificate')
  })
})

describe('decodeCsr', () => {
  it('reads the name, the key and what is asked for', () => {
    const decoded = request('requestRsa')
    expect(nameText(decoded.subject)).toBe('C=HR, O=Example, CN=example.com')
    expect(decoded.key.text).toBe('RSA, 2,048 bits (public exponent 65537)')
    expect(signatureName(decoded.signatureOid)).toBe('RSA with SHA-256')
    expect(decoded.extensions.map(({ name, critical, lines }) => [name, critical, lines])).toEqual([
      [
        'Subject alternative names',
        false,
        ['DNS: example.com', 'DNS: www.example.com', 'IP: 192.0.2.1'],
      ],
      ['Key usage', true, ['digital signature']],
      ['Extended key usage', false, ['TLS server (serverAuth)']],
    ])
    expect(decoded.attributes).toEqual([
      { name: 'challengePassword', value: 'secret123' },
      { name: 'unstructuredName', value: 'An unstructured name' },
    ])
  })

  it('reads a request that asks for nothing', () => {
    const decoded = request('requestEc')
    expect([decoded.extensions, decoded.attributes]).toEqual([[], []])
    expect(nameText(request('requestNoname').subject)).toBe('')
  })

  it('reads a request that leaves out its empty list of attributes', () => {
    const bytes = der(pem.requestEd)
    // The empty [0] goes, and the two lengths around it are two less.
    const at = String.fromCharCode(...bytes).indexOf('\xa0\x00')
    const shorter = Uint8Array.from([...bytes.subarray(0, at), ...bytes.subarray(at + 2)])
    expect(bytes[0]).toBe(0x30)
    expect(bytes[1]).toBe(0x81)
    shorter[2] -= 2
    expect(shorter[3]).toBe(0x30)
    shorter[4] -= 2
    const decoded = decodeCsr(shorter)
    expect(nameText(decoded.subject)).toBe('CN=ed.example')
    expect(decoded.attributes).toEqual([])
  })

  it('names an attribute it does not know by its number', () => {
    const bytes = changed(
      der(pem.requestRsa),
      '\x2a\x86\x48\x86\xf7\x0d\x01\x09\x07',
      '\x2a\x86\x48\x86\xf7\x0d\x01\x09\x63',
    )
    expect(decodeCsr(bytes).attributes[0]).toEqual({
      name: '1.2.840.113549.1.9.99',
      value: 'secret123',
    })
  })

  it.each([
    ['a certificate', () => der(pem.leaf)],
    ['a version 1 certificate', () => der(pem.v1)],
    ['a request that is cut short', () => der(pem.requestRsa).subarray(0, 200)],
    ['bytes that are no ASN.1', () => Uint8Array.of(9, 9, 9)],
  ])('refuses %s', (_, bytes) => {
    expect(() => decodeCsr(bytes())).toThrow(ToolError)
    expect(() => decodeCsr(bytes())).toThrow(
      'This could not be read as a certificate signing request',
    )
  })
})

describe('signatureFits', () => {
  it.each(['root', 'rsa384', 'rsa512', 'sha1', 'p256sha512', 'p384', 'p521', 'ecsha1', 'ed25519'])(
    'finds the signature of %s made with its own key',
    async (name) => {
      const decoded = certificate(name)
      expect(await signatureFits(decoded, decoded.key)).toBe(true)
    },
  )

  it.each(['requestRsa', 'requestEc', 'requestEd', 'requestLeaf'])(
    'finds %s signed with its own key',
    async (name) => {
      const decoded = request(name)
      expect(await signatureFits(decoded, decoded.key)).toBe(true)
    },
  )

  it('checks a certificate against the key of its issuer', async () => {
    const leaf = certificate('leaf')
    expect(await signatureFits(leaf, certificate('root').key)).toBe(true)
    expect(await signatureFits(leaf, certificate('rsa384').key)).toBe(false)
    // Its own key is of another kind than the signature.
    expect(await signatureFits(leaf, leaf.key)).toBeNull()
  })

  it.each([
    ['leaf', 'root', 'www.example.com', 'web.example.com'],
    ['p384', 'p384', 'p384.example', 'p385.example'],
    ['p521', 'p521', 'p521.example', 'p522.example'],
    ['ed25519', 'ed25519', '270601000000Z', '280601000000Z'],
  ])('sees that %s was changed after it was signed', async (name, issuer, from, to) => {
    const other = decodeCertificate(changed(der(pem[name]), from, to))
    expect(await signatureFits(other, certificate(issuer).key)).toBe(false)
  })

  it('sees a request that was changed', async () => {
    const other = decodeCsr(changed(der(pem.requestRsa), 'example.com', 'example.org'))
    expect(await signatureFits(other, other.key)).toBe(false)
  })

  it.each(['pss', 'md5', 'ed448', 'k256'])('cannot check %s', async (name) => {
    const decoded = certificate(name)
    expect(await signatureFits(decoded, decoded.key)).toBeNull()
  })

  it('reads ECDSA numbers that are shorter or longer than the full length', async () => {
    // Among these signatures are numbers with a zero byte in front and numbers without.
    const lengths = new Set()
    for (const name of ['p256sha512', 'ecsha1', 'p384', 'p521', 'requestEc', 'requestLeaf']) {
      const { signature } = name.startsWith('request') ? request(name) : certificate(name)
      lengths.add(signature[3] % 2)
    }
    expect([...lengths].sort()).toEqual([0, 1])
  })
})
