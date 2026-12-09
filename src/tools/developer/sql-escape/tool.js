import { SQL_DIALECT_FIELD, sqlEscape } from '#lib/text/escapes.js'

export const inputLabel = 'Text'
export const outputLabel = 'SQL string'

export const options = [
  SQL_DIALECT_FIELD,
  { id: 'quotes', type: 'switch', label: 'Add the quotes around it', default: true },
]

export const run = (input, options) => sqlEscape(input, options)

export const examples = [
  { input: "It's 5 o'clock", output: "'It''s 5 o''clock'" },
  {
    input: 'O\'Brien\\Smith said "hi"\nand left',
    options: { dialect: 'mysql' },
    output: "'O\\'Brien\\\\Smith said \\\"hi\\\"\\nand left'",
  },
  {
    input: "O'Brien\\Smith\n\tnext line",
    options: { dialect: 'postgres' },
    output: "E'O''Brien\\\\Smith\\n\\tnext line'",
  },
  { input: "O'Brien", options: { quotes: false }, output: "O''Brien" },
  { input: 'tab\there', options: { dialect: 'postgres', quotes: false }, output: 'tab\\there' },
]
