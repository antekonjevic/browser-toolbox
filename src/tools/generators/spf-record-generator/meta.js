export default {
  slug: 'spf-record-generator',
  title: 'SPF record generator',
  description:
    'Build the SPF TXT record that lists which servers may send email for your domain, and catch records that need too many DNS lookups.',
  kind: 'custom',
  keywords: [
    'spf txt record',
    'v=spf1',
    'email authentication',
    'sender policy framework',
    'spf include',
  ],
  related: ['dkim-record-generator', 'dmarc-record-generator'],
  notice:
    'Publish the value as a TXT record on the domain itself. A domain may have only one SPF record.',
}
