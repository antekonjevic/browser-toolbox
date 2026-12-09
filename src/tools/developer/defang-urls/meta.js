export default {
  slug: 'defang-urls',
  title: 'Defang URLs and IPs',
  description:
    'Make URLs, domains, IP addresses and email addresses unclickable for a security report: hxxp://example[.]com, 192[.]0[.]2[.]1.',
  kind: 'transform',
  keywords: [
    'defang url',
    'defang ip',
    'hxxp',
    'ioc defang',
    'unclickable link',
    'sanitize malicious url',
    'threat intel sharing',
  ],
  related: ['refang-urls', 'url-extractor', 'safelinks-decoder', 'url-parser'],
  inverse: 'refang-urls',
  roundTrip: true,
}
