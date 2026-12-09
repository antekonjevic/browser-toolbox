export const inputLabel = 'Text'
export const outputLabel = 'Plain text'

export const options = [
  { id: 'quotes', type: 'switch', label: 'Curly quotes to straight quotes', default: true },
  {
    id: 'dashes',
    type: 'switch',
    label: 'Dashes to hyphens (an em dash becomes two)',
    default: true,
  },
  { id: 'ellipsis', type: 'switch', label: 'Ellipsis character to three dots', default: true },
]

// Opening, closing, low and angle quotes, and the prime signs used for feet and inches.
const DOUBLE = /[“”„‟«»″‶〝〞＂]/g
const SINGLE = /[‘’‚‛‹›′‵＇]/g

export function run(input, { quotes, dashes, ellipsis }) {
  let text = input
  if (quotes) text = text.replace(DOUBLE, '"').replace(SINGLE, "'")
  if (dashes) {
    // Em dash and horizontal bar; then en dash, figure dash, minus sign and the special hyphens.
    text = text.replace(/[—―]/g, '--').replace(/[–‒−‐‑]/g, '-')
  }
  if (ellipsis) text = text.replace(/…/g, '...')
  return text
}

export const examples = [
  {
    input: '“It’s a ‘smart’ quote,” she said — pages 10–12… «Voilà» and „so“.',
    output: '"It\'s a \'smart\' quote," she said -- pages 10-12... "Voilà" and "so".',
  },
  {
    input: 'echo “hello” – it’s 5′ 10″…',
    options: { dashes: false, ellipsis: false },
    output: 'echo "hello" – it\'s 5\' 10"…',
  },
  { input: '“Wait…” — 3 − 1', options: { quotes: false }, output: '“Wait...” -- 3 - 1' },
]
