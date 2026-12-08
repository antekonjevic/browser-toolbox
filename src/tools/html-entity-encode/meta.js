export default {
  slug: 'html-entity-encode',
  title: 'HTML entity encode',
  description:
    'Escape text for HTML: & < > " and \' become entities, and optionally every non-ASCII character becomes &#x…;.',
  category: 'encoding',
  kind: 'transform',
  keywords: [
    'html escape',
    'html encode',
    'escape html',
    'htmlspecialchars',
    'character references',
  ],
  related: ['html-entity-decode', 'url-encode', 'strip-html'],
  inverse: 'html-entity-decode',
  roundTrip: true,
}
