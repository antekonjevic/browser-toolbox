import { jsonUnescape } from '#lib/text/escapes.js'

export const inputLabel = 'Escaped JSON string'
export const outputLabel = 'Text'

export const run = (input) => jsonUnescape(input)

export const examples = [
  {
    input: 'She said \\"hi\\".\\nPath: C:\\\\temp\\tdone',
    output: 'She said "hi".\nPath: C:\\temp\tdone',
  },
  { input: '"caf\\u00e9 \\ud83d\\udc4d\\ud83c\\udffd"', output: 'café 👍🏽' },
  {
    input: 'a\\/b and "bare quotes"\nwith a real line break',
    output: 'a/b and "bare quotes"\nwith a real line break',
  },
  { input: '"', output: '"' },
]

export const invalid = ['C:\\path\\x', '"\\u12"', 'ends with \\']
