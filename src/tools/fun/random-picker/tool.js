import { listItems, pick } from '#lib/text/lists.js'

export const inputLabel = 'List (one item per line)'
export const outputLabel = 'Picked'

export const options = [
  { id: 'count', type: 'number', label: 'How many', default: 1, min: 1, max: 1000, integer: true },
  { id: 'repeats', type: 'switch', label: 'Allow repeats', default: false },
]

// A pick is random: the button picks again.
export const again = 'Pick again'

export const run = (input, { count, repeats }, random) =>
  pick(listItems(input), count, random, repeats).join('\n')

const SAMPLE = 'Alice\nBob\nCarol\nDave\nErin\nFrank\nGrace\nHeidi\nIvan\nJudy'

export const examples = [
  { input: SAMPLE, seed: 1, output: 'Grace', pattern: /^[A-Z][a-z]+$/ },
  { input: SAMPLE, options: { count: 3 }, seed: 2, output: 'Judy\nBob\nHeidi' },
  {
    input: 'heads\ntails',
    options: { count: 5, repeats: true },
    seed: 3,
    output: 'heads\nheads\ntails\ntails\nheads',
  },
]

export const invalid = ['  \n ', { input: 'a\nb', options: { count: 3 } }]
