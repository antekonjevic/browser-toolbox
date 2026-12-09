export default {
  slug: 'dkim-record-generator',
  title: 'DKIM record generator',
  description:
    'Generate a DKIM key pair in your browser and get the TXT record to publish for your selector and domain. The private key never leaves the page.',
  kind: 'custom',
  keywords: [
    'dkim key generator',
    'dkim txt record',
    'domainkey',
    'email authentication',
    'dkim selector',
    'rsa dkim key',
  ],
  related: ['spf-record-generator', 'dmarc-record-generator'],
  notice:
    'Whoever has the private key can sign mail as your domain. Keep it on your mail server only, and make a new pair if it may have leaked.',
}
