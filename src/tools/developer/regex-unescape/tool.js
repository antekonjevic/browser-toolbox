import { regexUnescape } from '#lib/text/escapes.js'

export const inputLabel = 'Escaped pattern'
export const outputLabel = 'Text it matches'

export const run = (input) => regexUnescape(input)

export const examples = [
  {
    input: 'Price: \\$5\\.00 \\(approx\\.\\) \\[a\\+b\\]\\*2\\?',
    output: 'Price: $5.00 (approx.) [a+b]*2?',
  },
  {
    input: 'https:\\/\\/example\\.com\\/a\\?b=1\\|2\\nC:\\\\temp\\t\\^\\{end\\}',
    output: 'https://example.com/a?b=1|2\nC:\\temp\t^{end}',
  },
  { input: '\\x41\\u00e9\\u{1f600}\\-\\0 plain.text', output: 'Aé😀-\u0000 plain.text' },
]

export const invalid = ['\\d+', 'word\\b', '(a)\\1']
