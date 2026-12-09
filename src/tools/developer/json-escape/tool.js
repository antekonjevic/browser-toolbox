import { jsonEscape } from '#lib/text/escapes.js'

export const inputLabel = 'Text'
export const outputLabel = 'Escaped for JSON'

export const options = [
  { id: 'quotes', type: 'switch', label: 'Add the quotes around it', default: false },
  { id: 'ascii', type: 'switch', label: 'Escape everything outside ASCII', default: false },
]

export const run = (input, options) => jsonEscape(input, options)

export const examples = [
  {
    input: 'She said "hi".\nPath: C:\\temp\tdone',
    output: 'She said \\"hi\\".\\nPath: C:\\\\temp\\tdone',
  },
  {
    input: 'café 👍🏽',
    options: { quotes: true, ascii: true },
    output: '"caf\\u00e9 \\ud83d\\udc4d\\ud83c\\udffd"',
  },
  { input: "a/b <tag> 'single'", options: { quotes: true }, output: '"a/b <tag> \'single\'"' },
]
