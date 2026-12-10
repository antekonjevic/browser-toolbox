import { listItems, teams } from '#lib/text/lists.js'

export const inputLabel = 'Names (one per line)'
export const outputLabel = 'Teams'

export const options = [
  {
    id: 'count',
    type: 'number',
    label: 'Number of teams',
    default: 2,
    min: 2,
    max: 100,
    integer: true,
  },
]

// The split is random: the button deals the names again.
export const again = 'Shuffle again'

export const run = (input, { count }, random) =>
  teams(listItems(input), count, random)
    .map((team, i) => [`Team ${i + 1}`, ...team].join('\n'))
    .join('\n\n')

const SAMPLE = 'Alice\nBob\nCarol\nDave\nErin\nFrank\nGrace\nHeidi\nIvan\nJudy'

export const examples = [
  {
    input: SAMPLE,
    seed: 1,
    output: 'Team 1\nGrace\nAlice\nIvan\nBob\nHeidi\n\nTeam 2\nErin\nFrank\nCarol\nDave\nJudy',
    pattern: /^Team 1\n([A-Z][a-z]+\n){5}\nTeam 2(\n[A-Z][a-z]+){5}$/,
  },
  {
    input: SAMPLE,
    options: { count: 3 },
    seed: 2,
    output:
      'Team 1\nJudy\nCarol\nDave\nIvan\n\nTeam 2\nBob\nFrank\nErin\n\nTeam 3\nHeidi\nGrace\nAlice',
  },
]

export const invalid = ['just one name', { input: 'a\nb\nc', options: { count: 4 } }]
