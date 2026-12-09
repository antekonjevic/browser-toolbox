export default {
  slug: 'dmarc-record-generator',
  title: 'DMARC record generator',
  description:
    'Build a DMARC TXT record: choose what happens to email that fails SPF and DKIM, and where the reports about it are sent.',
  kind: 'custom',
  keywords: [
    'dmarc txt record',
    'v=DMARC1',
    'email authentication',
    'p=reject',
    'dmarc policy',
    'rua',
  ],
  related: ['spf-record-generator', 'dkim-record-generator'],
  notice:
    'Publish the value as a TXT record named _dmarc on your domain, such as _dmarc.example.com. Start with “Only report” and read the reports before tightening the policy.',
}
