import { SHELL_STYLE_FIELD, shellEscape } from '#lib/text/escapes.js'

export const inputLabel = 'Text'
export const outputLabel = 'One shell word'

export const options = [SHELL_STYLE_FIELD]

export const run = (input, { style }) => shellEscape(input, style)

export const examples = [
  { input: "it's a file name.txt", output: "'it'\\''s a file name.txt'" },
  {
    input: 'Price: $HOME is "5" `now` \\ done',
    options: { style: 'double' },
    output: '"Price: \\$HOME is \\"5\\" \\`now\\` \\\\ done"',
  },
  {
    input: "line one\nline two\tit's\u{7}",
    options: { style: 'ansi' },
    output: "$'line one\\nline two\\tit\\'s\\x07'",
  },
  { input: "it's $env:PATH", options: { style: 'powershell' }, output: "'it''s $env:PATH'" },
  { input: 'plain', output: "'plain'" },
]
