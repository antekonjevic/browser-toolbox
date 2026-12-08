import { unescapeUnicode } from '../../lib/unicode-escape.js'

export const run = (input) => unescapeUnicode(input)

export const examples = [
  { input: 'caf\\u00e9 \\ud83d\\udc4d', output: 'café 👍' },
  { input: '\\u{1F600} and \\U0001F44D', output: '😀 and 👍' },
  { input: 'U+0048 U+0069, \\x41', output: 'H i, A' },
]
