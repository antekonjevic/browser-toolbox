import { decodeCsr } from '#lib/crypto/x509.js'
import { requestsText } from '#lib/crypto/x509-text.js'
import { readAsn1Input } from '#lib/serialization/asn1.js'
import { ToolError } from '#toolkit/tool-error.js'

export const inputLabel = 'Certificate signing request'
export const outputLabel = 'What it says'
export const inputHint =
  'As PEM (-----BEGIN CERTIFICATE REQUEST-----), Base64 or hex. The request is not sent anywhere.'

export async function run(input) {
  const blocks = readAsn1Input(input)
  const requests = blocks.filter(
    ({ label }) => label === null || /^(?:NEW )?CERTIFICATE REQUEST$/.test(label),
  )
  if (requests.length === 0) {
    const [{ label }] = blocks
    const hint = label.endsWith('CERTIFICATE') ? ' Use the Certificate decoder for it.' : ''
    throw new ToolError(
      `This is a block of the kind “${label}”, not a certificate signing request.${hint}`,
    )
  }
  return requestsText(requests.map(({ bytes }) => decodeCsr(bytes)))
}

// Requests made with OpenSSL for names under example.com.
const REQUEST = `-----BEGIN CERTIFICATE REQUEST-----
MIIBMDCB1gIBADA6MQswCQYDVQQGEwJIUjEVMBMGA1UECgwMVG9vbGJveCBUZXN0
MRQwEgYDVQQDDAtleGFtcGxlLmNvbTBZMBMGByqGSM49AgEGCCqGSM49AwEHA0IA
BNd32WiVtHUhK69sPU+mwj48KfccibTylL4quCtYTxH4rbXTaae0ttMz7DymMsao
5c60XoOE5jiHuBkL6GxJboigOjA4BgkqhkiG9w0BCQ4xKzApMCcGA1UdEQQgMB6C
C2V4YW1wbGUuY29tgg93d3cuZXhhbXBsZS5jb20wCgYIKoZIzj0EAwIDSQAwRgIh
AODQ4GnGD/+LTpCZX54wB0XAEUvA8zUgVNdoXGsFUz6DAiEAg1ItFC9ycTXbuNIs
eECi+FzSOa5fJ63PPd1z4IYCKKQ=
-----END CERTIFICATE REQUEST-----`

const WITH_MORE = `-----BEGIN CERTIFICATE REQUEST-----
MIIDHzCCAgcCAQAwNTELMAkGA1UEBhMCSFIxEDAOBgNVBAoMB0V4YW1wbGUxFDAS
BgNVBAMMC2V4YW1wbGUuY29tMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKC
AQEAtjgkxlgLXVZU11B/8+90YtNTozY71dj4QxSIOoOCFMSfSJIN+eLz2JJtRqaM
Bf4yT1VNmc1RGPM8WQ3GCmhBf4rk/Ceon1RxkP7ww5UBjh00sWW2JhSzaDIkC4oy
7RXxNDMFGV/gs2njCgJo0QvJ6XxnRADZAJof6wFqar3BV1tVBSjANP2zLUpCyBlK
cmPP9pwAjCPKyqgQX8iKp9xVGrtP+RuPnbyKLyRhk0lellJ5vdTujqP4T+ItgnC4
e9xbUerO0kpelINigiliUCNBJB+wSZMN1S5U7hDyf8Rg72ywJOUDrh8easEjhdqh
pJwVH3gdpqINU+CoCc643nUmhwIDAQABoIGkMBgGCSqGSIb3DQEJBzELDAlzZWNy
ZXQxMjMwIwYJKoZIhvcNAQkCMRYMFEFuIHVuc3RydWN0dXJlZCBuYW1lMGMGCSqG
SIb3DQEJDjFWMFQwLQYDVR0RBCYwJIILZXhhbXBsZS5jb22CD3d3dy5leGFtcGxl
LmNvbYcEwAACATAOBgNVHQ8BAf8EBAMCB4AwEwYDVR0lBAwwCgYIKwYBBQUHAwEw
DQYJKoZIhvcNAQELBQADggEBADoE7UDbm1fNthjbxDy/FefgzECNv0RZrv+WT1o+
p7ikMz+FdqPvmU9EO5c61XyULmijFIKlnqaBt/6+THzRyb99P/Tdl5dN5uVt1s0+
N5K3nZH4j04nv6lTwkP0xvSbwtZ1rs6+Z1jQs0UPlZ9ji8eeSUgzzbY5Mu9YxtLI
4jkX+Jmv0FOmUknvyx1CR7zPD0noJ9SCnRjMTTaDCowb/Dyqed5Q0ntgSURs5eFi
MBxPtHzJPh/UUP9ScE2QBmkLk6iPXS0KuptCNsYeEkZQpG9SfTFDimjMqH/QD215
12A/f06MYJpqvoj3bo2XJSH6Sqe4j2CgToKTPvdQOuAOpJQ=
-----END CERTIFICATE REQUEST-----`

const SMALL = `-----BEGIN CERTIFICATE REQUEST-----
MIGUMEgCAQAwFTETMBEGA1UEAwwKZWQuZXhhbXBsZTAqMAUGAytlcAMhADr0mZmC
PIawoELjV7zZKoQSLcfSAVdernquTdXqnI21oAAwBQYDK2VwA0EAu9yjj0j7wb64
vVnojsfTOKRwu3FhWLFgXU9sCyyDxBs9XyXeDJKdN29DvvKDHheH4/W+XZFe+mbp
R3Ap1N5CCQ==
-----END CERTIFICATE REQUEST-----`

const CERTIFICATE = `-----BEGIN CERTIFICATE-----
MIHkMIGXAhRMGPMusp0w2aEDgf4mjrDN1zJTZDAFBgMrZXAwFTETMBEGA1UEAwwK
djEuZXhhbXBsZTAeFw0yNjA2MDEwMDAwMDBaFw0yNzA2MDEwMDAwMDBaMBUxEzAR
BgNVBAMMCnYxLmV4YW1wbGUwKjAFBgMrZXADIQAzWhAeNLUKzzS18W7QVQ5+LNPA
sHcPm99d801/VNFnNjAFBgMrZXADQQAPSDIqV/CDVaPxEULo5HdT++9pZCxn65yx
mv0gGb1bVTaQaD+KNWlIyaOxMebZmLr2LVqpHpYjiKhjPFJrnRoC
-----END CERTIFICATE-----`

export const examples = [
  {
    input: REQUEST,
    output: [
      'Subject: C=HR, O=Toolbox Test, CN=example.com',
      'Public key: EC, curve P-256 (256 bits)',
      'Signature algorithm: ECDSA with SHA-256',
      'Signature check: valid: made with the key of this request',
      'Asks for: Subject alternative names:',
      '  DNS: example.com',
      '  DNS: www.example.com',
      'Public key SHA-256: E3:97:FE:C2:EF:A1:31:DA:E1:87:E7:74:71:18:B4:49:A0:D8:9C:8D:F3:02:C7:9B:D6:A1:FE:5F:C7:66:BD:BA',
    ].join('\n'),
  },
  {
    input: WITH_MORE,
    output: [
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
  },
  {
    input: `${SMALL}\n${REQUEST}`,
    output: [
      'Request 1 of 2',
      'Subject: CN=ed.example',
      'Public key: Ed25519',
      'Signature algorithm: Ed25519',
      'Signature check: valid: made with the key of this request',
      'Public key SHA-256: C6:F8:89:52:86:6B:4C:F6:09:DD:A8:2A:EB:CB:AA:52:BA:A7:61:86:E2:45:40:F8:8F:3D:03:A4:79:66:71:FB',
      '',
      'Request 2 of 2',
      'Subject: C=HR, O=Toolbox Test, CN=example.com',
      'Public key: EC, curve P-256 (256 bits)',
      'Signature algorithm: ECDSA with SHA-256',
      'Signature check: valid: made with the key of this request',
      'Asks for: Subject alternative names:',
      '  DNS: example.com',
      '  DNS: www.example.com',
      'Public key SHA-256: E3:97:FE:C2:EF:A1:31:DA:E1:87:E7:74:71:18:B4:49:A0:D8:9C:8D:F3:02:C7:9B:D6:A1:FE:5F:C7:66:BD:BA',
    ].join('\n'),
  },
  // Without the PEM lines around it, as old tools write the label, and as hex.
  {
    input: SMALL.split('\n').slice(1, -1).join('\n'),
    output: [
      'Subject: CN=ed.example',
      'Public key: Ed25519',
      'Signature algorithm: Ed25519',
      'Signature check: valid: made with the key of this request',
      'Public key SHA-256: C6:F8:89:52:86:6B:4C:F6:09:DD:A8:2A:EB:CB:AA:52:BA:A7:61:86:E2:45:40:F8:8F:3D:03:A4:79:66:71:FB',
    ].join('\n'),
  },
  {
    input: SMALL.replaceAll('CERTIFICATE REQUEST', 'NEW CERTIFICATE REQUEST'),
    output: [
      'Subject: CN=ed.example',
      'Public key: Ed25519',
      'Signature algorithm: Ed25519',
      'Signature check: valid: made with the key of this request',
      'Public key SHA-256: C6:F8:89:52:86:6B:4C:F6:09:DD:A8:2A:EB:CB:AA:52:BA:A7:61:86:E2:45:40:F8:8F:3D:03:A4:79:66:71:FB',
    ].join('\n'),
  },
  {
    input:
      '308194304802010030153113301106035504030c0a65642e6578616d706c65302a300506032b65700321003af49999823c86b0a042e357bcd92a84122dc7d201575eae7aae4dd5ea9c8db5a000300506032b6570034100bbdca38f48fbc1beb8bd59e88ec7d338a470bb716158b1605d4f6c0b2c83c41b3d5f25de0c929d376f43bef2831e1787e3f5be5d915efa66e9477029d4de4209',
    output: [
      'Subject: CN=ed.example',
      'Public key: Ed25519',
      'Signature algorithm: Ed25519',
      'Signature check: valid: made with the key of this request',
      'Public key SHA-256: C6:F8:89:52:86:6B:4C:F6:09:DD:A8:2A:EB:CB:AA:52:BA:A7:61:86:E2:45:40:F8:8F:3D:03:A4:79:66:71:FB',
    ].join('\n'),
  },
  // A bundle: the certificate in it is passed over.
  {
    input: `${CERTIFICATE}\n${SMALL}`,
    output: [
      'Subject: CN=ed.example',
      'Public key: Ed25519',
      'Signature algorithm: Ed25519',
      'Signature check: valid: made with the key of this request',
      'Public key SHA-256: C6:F8:89:52:86:6B:4C:F6:09:DD:A8:2A:EB:CB:AA:52:BA:A7:61:86:E2:45:40:F8:8F:3D:03:A4:79:66:71:FB',
    ].join('\n'),
  },
]

export const invalid = [
  'hello, world!',
  CERTIFICATE,
  '-----BEGIN PRIVATE KEY-----\nAAAA\n-----END PRIVATE KEY-----',
  CERTIFICATE.split('\n').slice(1, -1).join(''),
  REQUEST.slice(0, 200),
]
