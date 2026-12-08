export default {
  slug: 'url-encode',
  title: 'URL encode',
  description:
    'Percent-encode text for use in a URL, as a query value or a whole address, with spaces as %20 or plus signs.',
  category: 'encoding',
  kind: 'transform',
  keywords: ['percent encoding', 'urlencode', 'encodeURIComponent', 'escape url'],
  related: ['url-decode', 'html-entity-encode', 'base64-encode'],
  inverse: 'url-decode',
  roundTrip: true,
}
