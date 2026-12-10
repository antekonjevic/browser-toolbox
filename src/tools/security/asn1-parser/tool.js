// Reads pasted PEM, hex or Base64 into ASN.1 trees (src/lib/asn1.js).
import { asn1Text, parseAsn1, readAsn1Input } from '#lib/serialization/asn1.js'

/** Every block of the input with its tree: { label, format, bytes, nodes }. */
export const readBlocks = (input) =>
  readAsn1Input(input).map((block) => ({ ...block, nodes: parseAsn1(block.bytes) }))

/** The heading of a block, such as "CERTIFICATE, PEM, 522 bytes". */
export function blockTitle({ label, format, bytes }) {
  const size = `${bytes.length} byte${bytes.length === 1 ? '' : 's'}`
  return [label, format, size].filter(Boolean).join(', ')
}

/** All blocks as indented text, for copying. */
export const blocksText = (blocks) =>
  blocks.map((block) => `${blockTitle(block)}\n${asn1Text(block.nodes)}`).join('\n\n')

// A self-signed P-256 certificate for example.com, made with OpenSSL.
export const SAMPLE = `-----BEGIN CERTIFICATE-----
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
