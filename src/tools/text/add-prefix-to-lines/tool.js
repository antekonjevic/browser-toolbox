import { SKIP_EMPTY_FIELD, mapLines } from '#lib/text/lines.js'

export const inputLabel = 'Lines'
export const outputLabel = 'Lines with the prefix'

export const options = [
  { id: 'prefix', type: 'text', label: 'Text to add before each line', default: '- ' },
  SKIP_EMPTY_FIELD,
]

export const run = (input, { prefix, skipEmpty }) =>
  mapLines(input, (line) => (skipEmpty && line.trim() === '' ? line : prefix + line))

export const examples = [
  { input: 'Milk\nBread\n\nEggs', output: '- Milk\n- Bread\n\n- Eggs' },
  {
    input: 'const a = 1\n\nreturn a',
    options: { prefix: '// ', skipEmpty: false },
    output: '// const a = 1\n// \n// return a',
  },
  { input: 'A quoted line', options: { prefix: '> ' }, output: '> A quoted line' },
]
