export default {
  slug: 'punycode-encode',
  title: 'Punycode encode',
  description:
    'Convert internationalized domain names such as münchen.de to their xn-- Punycode form, one domain per line.',
  category: 'encoding',
  kind: 'transform',
  keywords: ['idn', 'xn--', 'internationalized domain name', 'idna', 'domain to ascii'],
  related: ['punycode-decode', 'url-encode'],
  inverse: 'punycode-decode',
  roundTrip: true,
}
