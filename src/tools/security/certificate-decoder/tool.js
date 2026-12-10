import { decodeCertificate } from '#lib/crypto/x509.js'
import { certificatesText } from '#lib/crypto/x509-text.js'
import { readAsn1Input } from '#lib/serialization/asn1.js'
import { ToolError } from '#toolkit/tool-error.js'

export const inputLabel = 'Certificate'
export const outputLabel = 'What it says'
export const inputHint =
  'One certificate or a whole chain, as PEM (-----BEGIN CERTIFICATE-----), Base64 or hex. A signature is checked when the certificate of its issuer is pasted too.'

// A chain has a handful; every signature is checked against all the others.
const MOST = 50

export async function run(input, options, random, now) {
  const blocks = readAsn1Input(input)
  // Other blocks of a bundle, such as the key, are passed over.
  const certificates = blocks.filter(
    ({ label }) => label === null || /^(?:X509 |TRUSTED )?CERTIFICATE$/.test(label),
  )
  if (certificates.length === 0) {
    const [{ label }] = blocks
    const hint = label.endsWith('CERTIFICATE REQUEST') ? ' Use the CSR decoder for it.' : ''
    throw new ToolError(`This is a block of the kind “${label}”, not a certificate.${hint}`)
  }
  if (certificates.length > MOST) {
    throw new ToolError(
      `There are ${certificates.length} certificates here. Up to ${MOST} are decoded at a time.`,
    )
  }
  return certificatesText(
    certificates.map(({ bytes }) => decodeCertificate(bytes)),
    now,
  )
}

// Certificates made with OpenSSL for names under example.com.
const SELF_SIGNED = `-----BEGIN CERTIFICATE-----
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

const LEAF = `-----BEGIN CERTIFICATE-----
MIIFUTCCBDmgAwIBAgIIANHi86S1xtcwDQYJKoZIhvcNAQELBQAwQzELMAkGA1UE
BhMCSFIxFTATBgNVBAoMDFRvb2xib3ggVGVzdDEdMBsGA1UEAwwUVG9vbGJveCBU
ZXN0IFJvb3QgQ0EwHhcNMjYxMjAxMDAwMDAwWhcNMjcwMzAxMDAwMDAwWjCBpTEL
MAkGA1UEBhMCSFIxDzANBgNVBAgMBlphZ3JlYjEPMA0GA1UEBwwGWmFncmViMRYw
FAYDVQQKDA1FeGFtcGxlLCBJbmMuMSAwCgYDVQQLDANXZWIwEgYKCZImiZPyLGQB
AQwEd2ViMTEYMBYGA1UEAwwPd3d3LmV4YW1wbGUuY29tMSAwHgYJKoZIhvcNAQkB
FhFhZG1pbkBleGFtcGxlLmNvbTBZMBMGByqGSM49AgEGCCqGSM49AwEHA0IABI84
6jXnxOl6AqLJm2otx2HqS4852v7Rmatz761uTJz1QH71pXAxyWV4jLMVmpnB9SPX
IhzIuw84An7/IHNW/SqjggKvMIICqzAMBgNVHRMBAf8EAjAAMA8GA1UdDwEB/wQF
AwMHoIAwLgYDVR0lBCcwJQYIKwYBBQUHAwEGCCsGAQUFBwMCBggrBgEFBQcDAwYF
KgMEBQYwgbgGA1UdEQSBsDCBrYIPd3d3LmV4YW1wbGUuY29tgg0qLmV4YW1wbGUu
Y29thwTAAAIKhxAgAQ24AAAAAAAAAAAAAAABgRFhZG1pbkBleGFtcGxlLmNvbYYW
aHR0cHM6Ly9leGFtcGxlLmNvbS9pZKQzMDExFjAUBgNVBAoMDURpcmVjdG9yeSBP
cmcxFzAVBgNVBAMMDkRpcmVjdG9yeSBOYW1loA4GAyoDBKAHDAVvdGhlcogDKgME
MBkGA1UdEgQSMBCCDmNhLmV4YW1wbGUuY29tMB0GA1UdDgQWBBQuSr5bViANP/mE
nX5puvRIO9j3yTAfBgNVHSMEGDAWgBQDATyqjXIONMTFfNta4TZrHdgpYDCBgQYI
KwYBBQUHAQEEdTBzMCMGCCsGAQUFBzABhhdodHRwOi8vb2NzcC5leGFtcGxlLmNv
bTAqBggrBgEFBQcwAoYeaHR0cDovL2NhLmV4YW1wbGUuY29tL3Jvb3QuY3J0MCAG
BCoDBAmGGGh0dHA6Ly9vdGhlci5leGFtcGxlLmNvbTBYBgNVHR8EUTBPMCWgI6Ah
hh9odHRwOi8vY3JsLmV4YW1wbGUuY29tL3Jvb3QuY3JsMCagJKAihiBodHRwOi8v
Y3JsMi5leGFtcGxlLmNvbS9yb290LmNybDAbBgNVHSAEFDASMAgGBmeBDAECATAG
BgQqAwQFMBcGCCsGAQUFBwEYBAswCQIBBQIBEQIBBzAcBgorBgEEAdZ5AgQCBA4E
DAAKAAOqu8wAA93u/zASBgYqAwQFBgcBAf8EBQQDAQIDMA0GCSqGSIb3DQEBCwUA
A4IBAQCb6GCym8uST7YOGLXalfT1Vn7KL1+c8vqozSGGRQmP0tXqc15QG9yKrmFn
QVKBycIHeJm7eC31KyrLkJifWlZTjx51r3OYyYhmr5IGiY41r5Fqy8Ikzd2HH6wl
YeDDXwYH2M4H+EAZFcKvtKBBm49q5jIgYJ5015pPGi/GG7Ghipp5lxKmKHARI4eX
vVtHCZSg2hG1L83Vv376UAH3/JzcKpocMnFm893W8Gq27Dr86GA47yxt4bz8XFzv
RSp0BRRTpN5NSxNO4oCmW5FhDRIDcUt2EmDQSyysDJeMIhtG9n6YjOjU3mww0W7e
ZnElm3Xu5nzRC2oSx7TCVbrN+w4b
-----END CERTIFICATE-----`

const ROOT = `-----BEGIN CERTIFICATE-----
MIIDWTCCAkGgAwIBAgIUApv/GPU2GWXJHWVvOCzrtfvnrzwwDQYJKoZIhvcNAQEL
BQAwQzELMAkGA1UEBhMCSFIxFTATBgNVBAoMDFRvb2xib3ggVGVzdDEdMBsGA1UE
AwwUVG9vbGJveCBUZXN0IFJvb3QgQ0EwHhcNMjYwMTAxMDAwMDAwWhcNMzYwMTAx
MDAwMDAwWjBDMQswCQYDVQQGEwJIUjEVMBMGA1UECgwMVG9vbGJveCBUZXN0MR0w
GwYDVQQDDBRUb29sYm94IFRlc3QgUm9vdCBDQTCCASIwDQYJKoZIhvcNAQEBBQAD
ggEPADCCAQoCggEBAK9ggQ7TfMQFW2bRago8rtn04Z8Z6xCJ9YIDGfyKjGBCXp4w
PqqdT7NDoXktsnVoBZw7XlB1bqcPomdEIv+H2GsfGRI/ahoKlQHAShU59kwtyGm4
0iie4h4Pgxu9b/VTFcyDJLt9UmUDEkn3E+jUA83a/dSPvncfoqWGap2KtuoDBXI/
6/Ie74hyKirtlaxa9BK5Ctj3vXU+aA1Ec0PvL1qK/zC+zNV89AH4qMc9fzKWtSlH
ZWDXhfDDKjYm40YHbzwj1Tr9d0kZl18ekJLS0uxzeN9Q70+ddDhFtFax0RkOlqi9
ur3MmFEYk6vVQLHBWBDjKhXsk3UOCSaBeEeRpQECAwEAAaNFMEMwHQYDVR0OBBYE
FAMBPKqNcg40xMV821rhNmsd2ClgMBIGA1UdEwEB/wQIMAYBAf8CAQEwDgYDVR0P
AQH/BAQDAgEGMA0GCSqGSIb3DQEBCwUAA4IBAQCm2bKZjep59JD705HncEi1C5Q3
svoPDZ+AEIDb4QlvJKIqE0PyKCGdTP7a3Wc59uR7RrK8Vo/MA6pmJsVFA72E+qqC
7FmHQ4ZA1ydJspdrxYCbv1ojMzK/3AdZHqHQTcLr3z5AnpOo6STPUYiCcQQahyBi
h8yYRDQM7ajeZLq+ux9TmWxF3qECCUpqYcvsiuAcdMAzXOluBvlD/EqFO4yI/xT+
D2Co61JozsI7fMOO+slZo9R2xNLi8LdM6jppNXDNhM3ThVvKqz6lM00aNDQosVnt
BGs5Ta5xb9BVgMR7a5EuiryChoslVuTW8uJ81pTfBXgVubFvIYJYEwe1aubu
-----END CERTIFICATE-----`

const REQUEST = `-----BEGIN CERTIFICATE REQUEST-----
MIGUMEgCAQAwFTETMBEGA1UEAwwKZWQuZXhhbXBsZTAqMAUGAytlcAMhADr0mZmC
PIawoELjV7zZKoQSLcfSAVdernquTdXqnI21oAAwBQYDK2VwA0EAu9yjj0j7wb64
vVnojsfTOKRwu3FhWLFgXU9sCyyDxBs9XyXeDJKdN29DvvKDHheH4/W+XZFe+mbp
R3Ap1N5CCQ==
-----END CERTIFICATE REQUEST-----`

export const examples = [
  {
    input: SELF_SIGNED,
    now: '2026-12-10T12:00:00Z',
    output: [
      'Subject: C=HR, O=Toolbox Test, CN=example.com',
      'Issuer: C=HR, O=Toolbox Test, CN=example.com',
      'Valid from: 2026-12-08 19:49:19 UTC',
      'Valid until: 2027-01-07 19:49:19 UTC',
      'Status: valid now (expires in 28 days)',
      'Serial number: 57:BC:AC:AE:4A:D8:2A:2B:05:63:6D:6E:4A:7A:D8:E1:D3:FA:4B:60',
      'Version: 3',
      'Public key: EC, curve P-256 (256 bits)',
      'Signature algorithm: ECDSA with SHA-256',
      'Signature check: valid: made with the key of this certificate itself (self-signed)',
      'Subject key identifier: 53:8F:CB:80:D0:18:7F:F9:D6:84:C5:DC:A5:0D:4E:3E:24:C5:C8:1E',
      'Subject alternative names:',
      '  DNS: example.com',
      '  DNS: www.example.com',
      '  IP: 127.0.0.1',
      'Key usage (critical): digital signature, key encipherment',
      'Extended key usage: TLS server (serverAuth), TLS client (clientAuth)',
      'Basic constraints (critical): not a certificate authority',
      'SHA-256 fingerprint: C9:9A:23:68:80:9B:1A:EE:C0:9F:86:A2:CF:A3:6C:9A:E2:22:68:7C:7F:45:6B:DE:C0:1D:5F:FA:87:AE:00:71',
      'SHA-1 fingerprint: D3:71:95:B7:5A:13:5B:6F:CF:AF:C3:0E:81:A5:64:C1:4A:2C:DD:45',
      'Public key SHA-256: E9:B7:C2:54:19:FD:AD:9C:6F:16:0B:C1:1A:A5:82:CA:9A:EA:C3:E2:C1:B6:1A:51:57:15:D6:5C:EE:81:A0:E7',
    ].join('\n'),
    pattern:
      /^Subject: C=HR, O=Toolbox Test, CN=example\.com\n[\s\S]+\nPublic key SHA-256: [0-9A-F:]{95}$/,
  },
  {
    input: `${LEAF}\n${ROOT}`,
    now: '2026-12-10T12:00:00Z',
    output: [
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
  },
  {
    input: LEAF,
    now: '2027-03-02T00:00:00Z',
    output: [
      'Subject: C=HR, ST=Zagreb, L=Zagreb, O=Example\\, Inc., OU=Web+UID=web1, CN=www.example.com, emailAddress=admin@example.com',
      'Issuer: C=HR, O=Toolbox Test, CN=Toolbox Test Root CA',
      'Valid from: 2026-12-01 00:00:00 UTC',
      'Valid until: 2027-03-01 00:00:00 UTC',
      'Status: expired yesterday',
      'Serial number: D1:E2:F3:A4:B5:C6:D7',
      'Version: 3',
      'Public key: EC, curve P-256 (256 bits)',
      'Signature algorithm: RSA with SHA-256',
      'Signature check: not checked: the certificate of the issuer is not in the input',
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
    ].join('\n'),
  },
  // Without the PEM lines around it, and as hex.
  {
    input: SELF_SIGNED.split('\n').slice(1, -1).join(''),
    now: '2026-12-01T00:00:00Z',
    output: [
      'Subject: C=HR, O=Toolbox Test, CN=example.com',
      'Issuer: C=HR, O=Toolbox Test, CN=example.com',
      'Valid from: 2026-12-08 19:49:19 UTC',
      'Valid until: 2027-01-07 19:49:19 UTC',
      'Status: not valid yet (starts in 7 days)',
      'Serial number: 57:BC:AC:AE:4A:D8:2A:2B:05:63:6D:6E:4A:7A:D8:E1:D3:FA:4B:60',
      'Version: 3',
      'Public key: EC, curve P-256 (256 bits)',
      'Signature algorithm: ECDSA with SHA-256',
      'Signature check: valid: made with the key of this certificate itself (self-signed)',
      'Subject key identifier: 53:8F:CB:80:D0:18:7F:F9:D6:84:C5:DC:A5:0D:4E:3E:24:C5:C8:1E',
      'Subject alternative names:',
      '  DNS: example.com',
      '  DNS: www.example.com',
      '  IP: 127.0.0.1',
      'Key usage (critical): digital signature, key encipherment',
      'Extended key usage: TLS server (serverAuth), TLS client (clientAuth)',
      'Basic constraints (critical): not a certificate authority',
      'SHA-256 fingerprint: C9:9A:23:68:80:9B:1A:EE:C0:9F:86:A2:CF:A3:6C:9A:E2:22:68:7C:7F:45:6B:DE:C0:1D:5F:FA:87:AE:00:71',
      'SHA-1 fingerprint: D3:71:95:B7:5A:13:5B:6F:CF:AF:C3:0E:81:A5:64:C1:4A:2C:DD:45',
      'Public key SHA-256: E9:B7:C2:54:19:FD:AD:9C:6F:16:0B:C1:1A:A5:82:CA:9A:EA:C3:E2:C1:B6:1A:51:57:15:D6:5C:EE:81:A0:E7',
    ].join('\n'),
  },
  {
    input:
      '3081e430819702144c18f32eb29d30d9a10381fe268eb0cdd7325364300506032b657030153113301106035504030c0a76312e6578616d706c65301e170d3236303630313030303030305a170d3237303630313030303030305a30153113301106035504030c0a76312e6578616d706c65302a300506032b6570032100335a101e34b50acf34b5f16ed0550e7e2cd3c0b0770f9bdf5df34d7f54d16736300506032b65700341000f48322a57f08355a3f11142e8e47753fbef69642c67eb9cb19afd2019bd5b553690683f8a356948c9a3b131e6d998baf62d5aa91e962388a8633c526b9d1a02',
    now: '2026-12-10T12:00:00Z',
    output: [
      'Subject: CN=v1.example',
      'Issuer: CN=v1.example',
      'Valid from: 2026-06-01 00:00:00 UTC',
      'Valid until: 2027-06-01 00:00:00 UTC',
      'Status: valid now (expires in 172 days)',
      'Serial number: 4C:18:F3:2E:B2:9D:30:D9:A1:03:81:FE:26:8E:B0:CD:D7:32:53:64',
      'Version: 1',
      'Public key: Ed25519',
      'Signature algorithm: Ed25519',
      'Signature check: valid: made with the key of this certificate itself (self-signed)',
      'SHA-256 fingerprint: 13:E7:26:9F:A2:90:A5:4F:54:30:D2:2C:13:CC:28:B8:59:4F:29:36:81:75:F0:FD:58:20:06:98:A7:E2:AB:D8',
      'SHA-1 fingerprint: 86:48:9A:2F:1E:E7:45:A1:71:ED:6B:B0:B3:E9:7F:E3:96:D4:7B:2F',
      'Public key SHA-256: 18:00:0A:49:83:14:65:F4:80:E5:D7:27:2D:DD:6E:AE:41:AD:99:54:15:D2:4A:0E:2A:5A:8D:58:ED:DC:F3:42',
    ].join('\n'),
  },
  // A bundle: the request in it is passed over.
  {
    input: `${REQUEST}\n${SELF_SIGNED}`,
    now: '2026-12-10T12:00:00Z',
    output: [
      'Subject: C=HR, O=Toolbox Test, CN=example.com',
      'Issuer: C=HR, O=Toolbox Test, CN=example.com',
      'Valid from: 2026-12-08 19:49:19 UTC',
      'Valid until: 2027-01-07 19:49:19 UTC',
      'Status: valid now (expires in 28 days)',
      'Serial number: 57:BC:AC:AE:4A:D8:2A:2B:05:63:6D:6E:4A:7A:D8:E1:D3:FA:4B:60',
      'Version: 3',
      'Public key: EC, curve P-256 (256 bits)',
      'Signature algorithm: ECDSA with SHA-256',
      'Signature check: valid: made with the key of this certificate itself (self-signed)',
      'Subject key identifier: 53:8F:CB:80:D0:18:7F:F9:D6:84:C5:DC:A5:0D:4E:3E:24:C5:C8:1E',
      'Subject alternative names:',
      '  DNS: example.com',
      '  DNS: www.example.com',
      '  IP: 127.0.0.1',
      'Key usage (critical): digital signature, key encipherment',
      'Extended key usage: TLS server (serverAuth), TLS client (clientAuth)',
      'Basic constraints (critical): not a certificate authority',
      'SHA-256 fingerprint: C9:9A:23:68:80:9B:1A:EE:C0:9F:86:A2:CF:A3:6C:9A:E2:22:68:7C:7F:45:6B:DE:C0:1D:5F:FA:87:AE:00:71',
      'SHA-1 fingerprint: D3:71:95:B7:5A:13:5B:6F:CF:AF:C3:0E:81:A5:64:C1:4A:2C:DD:45',
      'Public key SHA-256: E9:B7:C2:54:19:FD:AD:9C:6F:16:0B:C1:1A:A5:82:CA:9A:EA:C3:E2:C1:B6:1A:51:57:15:D6:5C:EE:81:A0:E7',
    ].join('\n'),
  },
]

export const invalid = [
  'hello, world!',
  REQUEST,
  '-----BEGIN PRIVATE KEY-----\nAAAA\n-----END PRIVATE KEY-----',
  REQUEST.split('\n').slice(1, -1).join(''),
  SELF_SIGNED.slice(0, 300),
  `${SELF_SIGNED}\n`.repeat(51),
]
