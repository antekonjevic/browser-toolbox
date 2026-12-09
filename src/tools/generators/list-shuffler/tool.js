import { listItems, shuffle } from '#lib/text/lists.js'

export const inputLabel = 'List (one item per line)'
export const outputLabel = 'Shuffled list'

// A shuffle is random: the button draws a new order.
export const again = 'Shuffle again'

export const run = (input, _options, random) => shuffle(listItems(input), random).join('\n')

const SAMPLE = 'Alice\nBob\nCarol\nDave\nErin\nFrank\nGrace\nHeidi\nIvan\nJudy'

export const examples = [
  {
    input: SAMPLE,
    seed: 1,
    output: 'Grace\nErin\nAlice\nFrank\nIvan\nCarol\nBob\nDave\nHeidi\nJudy',
    pattern: /^([A-Z][a-z]+(\n|$)){10}/,
  },
  { input: 'one\n\n  two  \nthree', seed: 4, output: 'two\none\nthree' },
  { input: 'only', seed: 1, output: 'only' },
]
