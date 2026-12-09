import { regexEscape } from '#lib/text/escapes.js'

export const inputLabel = 'Text'
export const outputLabel = 'Pattern that matches it'

export const options = [
  { id: 'slash', type: 'switch', label: 'Also escape /', default: true },
  {
    id: 'breaks',
    type: 'switch',
    label: 'Write line breaks and tabs as \\n and \\t',
    default: true,
  },
]

export const run = (input, options) => regexEscape(input, options)

export const examples = [
  {
    input: 'Price: $5.00 (approx.) [a+b]*2?',
    output: 'Price: \\$5\\.00 \\(approx\\.\\) \\[a\\+b\\]\\*2\\?',
  },
  {
    input: 'https://example.com/a?b=1|2\nC:\\temp\t^{end}',
    output: 'https:\\/\\/example\\.com\\/a\\?b=1\\|2\\nC:\\\\temp\\t\\^\\{end\\}',
  },
  { input: 'a/b\nc', options: { slash: false, breaks: false }, output: 'a/b\nc' },
]
