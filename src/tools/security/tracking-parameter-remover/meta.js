export default {
  slug: 'tracking-parameter-remover',
  title: 'Tracking parameter remover',
  description:
    'Paste links or a whole text and get them back without utm_source, fbclid, gclid and other tracking parameters. Nothing is opened or sent.',
  kind: 'transform',
  keywords: [
    'remove utm parameters',
    'clean url',
    'strip tracking',
    'remove fbclid',
    'link cleaner',
    'utm remover',
  ],
  related: ['url-parser', 'url-decode', 'canonical-tag-generator', 'query-string-to-json'],
  notice:
    'Removed are the parameters that only say where a visitor came from: the utm_ tags, those of Matomo and HubSpot, and the click ids of Google (gclid, gbraid, srsltid), Meta (fbclid, igshid), Microsoft, TikTok, X, LinkedIn, Pinterest, Yandex and the common mail and affiliate tools. Every other parameter stays exactly as it was written.',
}
