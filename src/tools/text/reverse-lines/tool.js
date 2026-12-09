import { splitLines } from '#lib/text/lines.js'

export const inputLabel = 'Lines'
export const outputLabel = 'Lines in reverse order'

export function run(input) {
  // A line break at the very end stays at the end, and does not become an empty first line.
  const ending = /(\r\n|\r|\n)$/.test(input) ? '\n' : ''
  const body = ending ? input.replace(/(\r\n|\r|\n)$/, '') : input
  return splitLines(body).reverse().join('\n') + ending
}

export const examples = [
  { input: 'first\nsecond\nthird', output: 'third\nsecond\nfirst' },
  { input: '1\n2\n\n3\n', output: '3\n\n2\n1\n' },
  { input: 'only one line', output: 'only one line' },
]
