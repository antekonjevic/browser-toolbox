export default {
  slug: 'regex-escape',
  title: 'Regex escape',
  description:
    'Escape text so a regular expression matches it literally: dots, brackets, stars and the other special characters get a backslash.',
  kind: 'transform',
  keywords: [
    'escape regex',
    'regexp escape',
    'regex special characters',
    'escape string for regex',
    're.escape',
    'preg_quote',
    'literal regex',
  ],
  related: ['regex-unescape', 'regex-tester', 'json-escape', 'find-and-replace'],
  inverse: 'regex-unescape',
  roundTrip: true,
}
