import { splitLines } from '#lib/text/lines.js'

export const inputLabel = 'Lines'
export const outputLabel = 'Lines without duplicates'

export const options = [
  { id: 'ignoreCase', type: 'switch', label: 'Ignore capitals', default: false },
  {
    id: 'ignoreSpaces',
    type: 'switch',
    label: 'Ignore spaces at the ends of lines',
    default: true,
  },
  { id: 'keepEmpty', type: 'switch', label: 'Keep empty lines', default: true },
]

/** Keeps the first of each line, in the order they came. */
export function run(input, { ignoreCase, ignoreSpaces, keepEmpty }) {
  const seen = new Set()
  return splitLines(input)
    .filter((line) => {
      if (line.trim() === '') return keepEmpty
      let key = ignoreSpaces ? line.trim() : line
      if (ignoreCase) key = key.toLowerCase()
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    .join('\n')
}

export const examples = [
  { input: 'apple\nbanana\napple\ncherry\nbanana ', output: 'apple\nbanana\ncherry' },
  { input: 'Apple\napple\nAPPLE\npear', options: { ignoreCase: true }, output: 'Apple\npear' },
  {
    input: 'a\n\na \n\nb',
    options: { ignoreSpaces: false, keepEmpty: false },
    output: 'a\na \nb',
  },
]
