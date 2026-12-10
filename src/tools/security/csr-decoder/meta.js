export default {
  slug: 'csr-decoder',
  title: 'CSR decoder',
  description:
    'Paste a certificate signing request (CSR, PEM) to read its subject, key, requested names and extensions, and to check its signature. Nothing is sent.',
  kind: 'transform',
  keywords: [
    'csr decoder',
    'decode certificate signing request',
    'csr checker',
    'pkcs10 decoder',
    'verify csr',
    'csr viewer',
  ],
  related: ['certificate-decoder', 'asn1-parser', 'pem-to-jwk', 'rsa-key-generator'],
}
