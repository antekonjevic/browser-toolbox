import { escapeUnicode } from '#lib/text/unicode-escape.js'

export const options = [
  {
    id: 'style',
    type: 'select',
    label: 'Style',
    data: [
      { value: 'js', label: 'JavaScript / JSON: \\uD83D\\uDC4D' },
      { value: 'braces', label: 'Modern JavaScript, Rust, Swift: \\u{1F44D}' },
      { value: 'python', label: 'Python, C, Java: \\U0001F44D' },
      { value: 'css', label: 'CSS: \\01F44D' },
      { value: 'codepoint', label: 'Code points: U+1F44D' },
    ],
    default: 'js',
  },
  { id: 'all', type: 'switch', label: 'Escape ASCII letters too', default: false },
]

export const run = (input, { style, all }) => escapeUnicode(input, { style, all })

export const examples = [
  { input: 'café 👍', output: 'caf\\u00E9 \\uD83D\\uDC4D' },
  { input: 'café 👍', options: { style: 'braces' }, output: 'caf\\u{E9} \\u{1F44D}' },
  { input: 'café 👍', options: { style: 'python' }, output: 'caf\\u00E9 \\U0001F44D' },
  { input: 'Hi', options: { style: 'codepoint' }, output: 'U+0048 U+0069' },
]
