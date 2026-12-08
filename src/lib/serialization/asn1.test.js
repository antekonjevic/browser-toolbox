import { describe, expect, it } from 'vitest'
import { asn1Text, describeNode, nodeDetail, parseAsn1, readAsn1Input } from './asn1.js'
import { ToolError } from '#toolkit/tool-error.js'

const bytes = (hex) =>
  Uint8Array.from(hex.match(/[0-9a-f]{2}/gi) ?? [], (pair) => parseInt(pair, 16))
const text = (hex) => asn1Text(parseAsn1(bytes(hex)))

// A self-signed P-256 certificate made with OpenSSL 4.1. The expected tree was
// checked against `openssl asn1parse -i` (same structure, offsets and values).
const CERTIFICATE = `-----BEGIN CERTIFICATE-----
MIICBjCCAaugAwIBAgIUV7ysrkrYKisFY21uSnrY4dP6S2AwCgYIKoZIzj0EAwIw
OjELMAkGA1UEBhMCSFIxFTATBgNVBAoMDFRvb2xib3ggVGVzdDEUMBIGA1UEAwwL
ZXhhbXBsZS5jb20wHhcNMjYxMjA4MTk0OTE5WhcNMjcwMTA3MTk0OTE5WjA6MQsw
CQYDVQQGEwJIUjEVMBMGA1UECgwMVG9vbGJveCBUZXN0MRQwEgYDVQQDDAtleGFt
cGxlLmNvbTBZMBMGByqGSM49AgEGCCqGSM49AwEHA0IABEZts6sACJPzzVZ8+Sx7
2k2mBJFBqUAFaCpmRp6+3xi6VPx0AbXqqwpogrhXco9/R+uZa2JppqD/67d5xX4y
O22jgY4wgYswHQYDVR0OBBYEFFOPy4DQGH/51oTF3KUNTj4kxcgeMC0GA1UdEQQm
MCSCC2V4YW1wbGUuY29tgg93d3cuZXhhbXBsZS5jb22HBH8AAAEwDgYDVR0PAQH/
BAQDAgWgMB0GA1UdJQQWMBQGCCsGAQUFBwMBBggrBgEFBQcDAjAMBgNVHRMBAf8E
AjAAMAoGCCqGSM49BAMCA0kAMEYCIQDtPypmfE8VwxRCAebbUDYTEAI3m+WMs7dC
lZa59IdM/QIhANOf/DOjgAy7w7PSkOOp8aiURQJW+97J/qHKWHvtGs57
-----END CERTIFICATE-----`

describe('parseAsn1 on a certificate', () => {
  const [block] = readAsn1Input(CERTIFICATE)
  const [root] = parseAsn1(block.bytes)
  const lines = asn1Text([root]).split('\n')

  it('reads the PEM block', () => {
    expect(block).toMatchObject({ label: 'CERTIFICATE', format: 'PEM' })
    expect(block.bytes.length).toBe(522)
  })

  it('gives offsets and lengths as openssl asn1parse does', () => {
    expect(root).toMatchObject({ offset: 0, headerLength: 4, length: 518, name: 'SEQUENCE' })
    const [tbs] = root.children
    expect(tbs).toMatchObject({ offset: 4, headerLength: 4, length: 427 })
    const serial = tbs.children[1]
    expect(serial).toMatchObject({ offset: 13, headerLength: 2, length: 20, name: 'INTEGER' })
  })

  it('names OIDs and reads strings, times and integers', () => {
    expect(lines).toContain('      INTEGER 2')
    expect(lines).toContain(
      '    INTEGER 159-bit number: 57 bc ac ae 4a d8 2a 2b 05 63 6d 6e 4a 7a d8 e1 d3 fa 4b 60',
    )
    expect(lines).toContain('      OBJECT IDENTIFIER 1.2.840.10045.4.3.2 ecdsa-with-SHA256')
    expect(lines).toContain('          PrintableString HR')
    expect(lines).toContain('          UTF8String Toolbox Test')
    expect(lines).toContain('      UTCTime 261208194919Z (2026-12-08 19:49:19 UTC)')
    expect(lines).toContain('        OBJECT IDENTIFIER 1.2.840.10045.3.1.7 prime256v1 (P-256)')
  })

  it('opens DER inside OCTET STRING and BIT STRING', () => {
    expect(asn1Text([root])).toContain(
      [
        '          OBJECT IDENTIFIER 2.5.29.17 subjectAltName',
        '          OCTET STRING (holding 1 element)',
        '            SEQUENCE (3 elements)',
        '              [2] 65 78 61 6d 70 6c 65 2e 63 6f 6d “example.com”',
        '              [2] 77 77 77 2e 65 78 61 6d 70 6c 65 2e 63 6f 6d “www.example.com”',
        '              [7] 7f 00 00 01',
      ].join('\n'),
    )
    // keyUsage: digitalSignature and keyEncipherment.
    expect(lines).toContain('            BIT STRING 101')
    expect(lines).toContain('  BIT STRING (holding 1 element)')
    // The EC public key point is not DER, so it stays bytes.
    expect(lines.find((line) => line.startsWith('      BIT STRING 04 46 6d'))).toBeDefined()
  })
})

describe('parseAsn1 values', () => {
  it.each([
    ['01 01 00', 'BOOLEAN FALSE'],
    ['01 01 ff', 'BOOLEAN TRUE'],
    ['01 02 00 00', 'BOOLEAN 00 00'],
    ['02 01 ff', 'INTEGER -1'],
    ['02 02 00 80', 'INTEGER 128'],
    ['02 00', 'INTEGER (empty)'],
    ['0a 01 05', 'ENUMERATED 5'],
    ['05 00', 'NULL'],
    // OpenSSL: asn1parse -genstr OID:2.25.329800735698586629295641978511506172918
    [
      '06 14 69 83 f0 9d a7 eb cf de e0 c7 a1 a7 b2 c0 94 8c c8 f9 d7 76',
      'OBJECT IDENTIFIER 2.25.329800735698586629295641978511506172918',
    ],
    ['06 03 88 37 03', 'OBJECT IDENTIFIER 2.999.3'],
    ['06 01 80', 'OBJECT IDENTIFIER 80'],
    ['06 00', 'OBJECT IDENTIFIER'],
    ['0d 02 01 02', 'RELATIVE-OID 1.2'],
    ['0c 03 63 61 66', 'UTF8String caf'],
    ['0c 01 ff', 'UTF8String ff'],
    ['1e 04 00 48 00 69', 'BMPString Hi'],
    ['1e 01 41', 'BMPString 41'],
    ['1c 04 00 01 f6 00', 'UniversalString 😀'],
    ['1c 03 00 00 41', 'UniversalString 00 00 41'],
    ['1c 04 00 11 00 00', 'UniversalString 00 11 00 00'],
    ['16 02 68 69', 'IA5String hi'],
    ['13 02 48 52', 'PrintableString HR'],
    ['09 01 40', 'REAL 40'],
    [
      '17 0d 39 39 31 32 33 31 32 33 35 39 35 39 5a',
      'UTCTime 991231235959Z (1999-12-31 23:59:59 UTC)',
    ],
    ['17 0b 32 36 31 32 30 38 31 39 34 39 5a', 'UTCTime 2612081949Z (2026-12-08 19:49:00 UTC)'],
    ['17 0f 32 36 31 32 30 38 31 39 34 39 2b 30 31 30 30', 'UTCTime 2612081949+0100'],
    [
      '18 11 32 30 32 36 31 32 30 38 31 39 34 39 31 39 2e 35 5a',
      'GeneralizedTime 20261208194919.5Z (2026-12-08 19:49:19 UTC)',
    ],
    ['03 02 05 a0', 'BIT STRING 101'],
    ['03 06 04 aa bb cc dd e0', 'BIT STRING aa bb cc dd e0 (4 unused bits)'],
    ['03 06 00 11 22 33 44 55', 'BIT STRING 11 22 33 44 55'],
    ['03 02 08 00', 'BIT STRING 08 00'],
    ['03 00', 'BIT STRING'],
    ['04 02 68 69', 'OCTET STRING 68 69 “hi”'],
    ['04 02 00 01', 'OCTET STRING 00 01'],
    ['04 01 41', 'OCTET STRING 41 “A”'],
    ['80 01 00', '[0] 00'],
    ['82 02 68 69', '[2] 68 69 “hi”'],
    ['c1 01 00', '[PRIVATE 1] 00'],
    ['61 00', '[APPLICATION 1] (0 elements)'],
    ['1f 81 00 00', '[UNIVERSAL 128]'],
    ['bf 1f 00', '[31] (0 elements)'],
  ])('%s → %s', (hex, expected) => {
    expect(text(hex)).toBe(expected)
  })

  it('only opens a string that holds exactly one known DER value', () => {
    // Two values, an unknown universal tag, and DER that is cut short.
    expect(text('04 06 02 01 01 02 01 02')).toBe('OCTET STRING 02 01 01 02 01 02')
    expect(text('04 02 0e 00')).toBe('OCTET STRING 0e 00')
    expect(text('04 03 30 05 00')).toBe('OCTET STRING 30 05 00')
    // A BIT STRING has to hold a constructed value.
    expect(text('03 03 00 05 00')).toBe('BIT STRING 0000010100000000')
    expect(text('03 05 00 30 02 05 00')).toBe(
      'BIT STRING (holding 1 element)\n  SEQUENCE (1 element)\n    NULL',
    )
  })

  it('reads BER indefinite lengths', () => {
    const [node] = parseAsn1(bytes('30 80 02 01 01 00 00'))
    expect(node).toMatchObject({ indefinite: true, headerLength: 2, length: 3, end: 7 })
    expect(asn1Text([node])).toBe('SEQUENCE (1 element)\n  INTEGER 1')
  })

  it('reads several values in a row', () => {
    expect(text('05 00 02 01 07')).toBe('NULL\nINTEGER 7')
  })

  it('describes nodes for the tree', () => {
    const [seq] = parseAsn1(bytes('30 03 02 01 01'))
    expect(describeNode(seq)).toBe('SEQUENCE (1 element)')
    expect(describeNode(seq.children[0])).toBe('INTEGER 1')
    expect(nodeDetail(seq)).toBe('(1 element)')
    expect(nodeDetail(parseAsn1(bytes('05 00'))[0])).toBe('')
  })
})

describe('parseAsn1 errors', () => {
  it.each([
    ['nothing', '', /no bytes/],
    ['a header without a length', '04', /starts at byte 0/],
    ['content cut short', '04 05 00', /starts at byte 0/],
    ['a long length cut short', '04 82 01', /starts at byte 0/],
    ['an impossible length', '04 87 01 01 01 01 01 01 01', /too large to be real/],
    ['a long tag cut short', '1f 81', /starts at byte 0/],
    ['a huge tag number', '1f ff ff ff ff 7f 00', /tag number is too large/],
    ['an indefinite primitive', '04 80 00 00', /only a constructed value/],
    ['a missing end-of-contents', '30 80 02 01 01', /starts at byte 0/],
    ['a cut inside a child', '30 03 02 05 01', /starts at byte 2/],
    ['deep nesting', '30 80 '.repeat(70) + '00 00 '.repeat(70), /nested too deeply/],
  ])('rejects %s', (_, hex, message) => {
    expect(() => parseAsn1(bytes(hex))).toThrow(ToolError)
    expect(() => parseAsn1(bytes(hex))).toThrow(message)
  })
})

describe('readAsn1Input', () => {
  it.each([
    ['30 03 02 01 01', 'hex'],
    ['30:03:02:01:01', 'hex'],
    ['0x3003020101', 'hex'],
    ['MAMCAQE=', 'Base64'],
  ])('reads %j as %s', (input, format) => {
    const [block] = readAsn1Input(input)
    expect(block).toEqual({ label: null, format, bytes: bytes('30 03 02 01 01') })
  })

  it('reads every PEM block, skipping header lines', () => {
    const input = [
      '-----BEGIN RSA PRIVATE KEY-----',
      'Proc-Type: 4,ENCRYPTED',
      'DEK-Info: AES-128-CBC,00',
      '',
      'MAMCAQE=',
      '-----END RSA PRIVATE KEY-----',
      'some text in between',
      '-----BEGIN PUBLIC KEY-----\nBQA=\n-----END PUBLIC KEY-----',
    ].join('\n')
    expect(readAsn1Input(input)).toEqual([
      { label: 'RSA PRIVATE KEY', format: 'PEM', bytes: bytes('30 03 02 01 01') },
      { label: 'PUBLIC KEY', format: 'PEM', bytes: bytes('05 00') },
    ])
  })

  it('rejects anything else', () => {
    expect(() => readAsn1Input('not *this*')).toThrow('This is not PEM, hex or Base64.')
  })
})
