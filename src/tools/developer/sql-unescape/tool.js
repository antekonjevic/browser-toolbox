import { SQL_DIALECT_FIELD, sqlUnescape } from '#lib/text/escapes.js'

export const inputLabel = 'SQL string'
export const outputLabel = 'Text'

export const options = [SQL_DIALECT_FIELD]

export const run = (input, options) => sqlUnescape(input, options)

export const examples = [
  { input: "'It''s 5 o''clock'", output: "It's 5 o'clock" },
  {
    input: "It''s unquoted and has a \\ backslash",
    output: "It's unquoted and has a \\ backslash",
  },
  {
    input: "'O\\'Brien\\\\Smith said \\\"hi\\\"\\nand ''left'' 100\\% \\Z\\0\\q'",
    options: { dialect: 'mysql' },
    output: "O'Brien\\Smith said \"hi\"\nand 'left' 100\\% \u001a\u0000q",
  },
  {
    input: "E'O''Brien\\\\Smith\\n\\tnext \\x41\\u00e9\\101 \\q'",
    options: { dialect: 'postgres' },
    output: "O'Brien\\Smith\n\tnext AéA q",
  },
  { input: "N'naïve'", output: 'naïve' },
]
