import { splitLines } from '#lib/text/lines.js'

export const inputLabel = 'List (one item per line)'
export const outputLabel = 'Comma-separated values'

const DELIMITERS = { comma: ', ', tight: ',', semicolon: '; ', pipe: ' | ', tab: '\t', space: ' ' }
const QUOTES = { none: '', double: '"', single: "'" }

export const options = [
  {
    id: 'delimiter',
    type: 'select',
    label: 'Separate items with',
    data: [
      { value: 'comma', label: 'Comma and space' },
      { value: 'tight', label: 'Comma' },
      { value: 'semicolon', label: 'Semicolon and space' },
      { value: 'pipe', label: 'Pipe |' },
      { value: 'tab', label: 'Tab' },
      { value: 'space', label: 'Space' },
    ],
    default: 'comma',
  },
  {
    id: 'quotes',
    type: 'segmented',
    label: 'Quotes around items',
    data: [
      { value: 'none', label: 'None' },
      { value: 'double', label: 'Double "' },
      { value: 'single', label: "Single '" },
    ],
    default: 'none',
  },
  { id: 'unique', type: 'switch', label: 'Leave out repeated items', default: false },
]

export function run(input, { delimiter, quotes, unique }) {
  let items = splitLines(input)
    .map((line) => line.trim())
    .filter(Boolean)
  if (unique) items = [...new Set(items)]
  const quote = QUOTES[quotes]
  return items.map((item) => quote + item + quote).join(DELIMITERS[delimiter])
}

export const examples = [
  { input: 'apple\nbanana\ncherry', output: 'apple, banana, cherry' },
  {
    input: 'alice@example.com\n\n  bob@example.com \nalice@example.com',
    options: { quotes: 'single', unique: true },
    output: "'alice@example.com', 'bob@example.com'",
  },
  { input: 'a\nb', options: { delimiter: 'tight', quotes: 'double' }, output: '"a","b"' },
  { input: 'a\nb', options: { delimiter: 'semicolon' }, output: 'a; b' },
  { input: 'a\nb', options: { delimiter: 'pipe' }, output: 'a | b' },
  { input: 'a\nb', options: { delimiter: 'tab' }, output: 'a\tb' },
  { input: 'a\nb', options: { delimiter: 'space' }, output: 'a b' },
]
