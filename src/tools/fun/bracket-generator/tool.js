import { listItems, shuffle } from '#lib/text/lists.js'
import { ToolError } from '#toolkit/tool-error.js'

// A draw can be made again; a seeded bracket always comes out the same.
export const again = ({ order }) => order === 'random' && 'Draw again'

export const fields = [
  {
    id: 'names',
    type: 'textarea',
    label: 'Players or teams (one per line)',
    default: '',
    required: true,
    rows: 8,
  },
  {
    id: 'order',
    type: 'segmented',
    label: 'Order',
    data: [
      { value: 'random', label: 'Random draw' },
      { value: 'seeded', label: 'Seeded as listed' },
    ],
    default: 'random',
  },
  { id: 'title', type: 'text', label: 'Title', default: '' },
]

const MOST = 32

/**
 * Where each seed starts in a bracket of `size` places, from top to bottom:
 * 1 against the last, and the best two can meet only in the final.
 */
export function seedOrder(size) {
  let order = [1]
  while (order.length < size) {
    const sum = order.length * 2 + 1
    order = order.flatMap((seed) => [seed, sum - seed])
  }
  return order
}

const roundName = (matches) =>
  ({ 1: 'Final', 2: 'Semifinals', 4: 'Quarterfinals' })[matches] ?? `Round of ${matches * 2}`

/**
 * The rounds of a single-elimination bracket. A match is two places: a name,
 * '' for a player who is not known yet, or null for nobody (a bye, in the
 * first round only). Whoever has a bye is written into the second round.
 */
export function makeRounds(players) {
  let size = 2
  while (size < players.length) size *= 2
  const places = seedOrder(size).map((seed) => players[seed - 1] ?? null)
  const first = Array.from({ length: size / 2 }, (_, i) => [places[i * 2], places[i * 2 + 1]])
  const rounds = [{ name: roundName(first.length), matches: first }]
  for (let matches = first.length / 2; matches >= 1; matches /= 2) {
    const before = rounds.at(-1).matches
    const through = (match) => (rounds.length === 1 && match[1] === null ? match[0] : '')
    rounds.push({
      name: roundName(matches),
      matches: Array.from({ length: matches }, (_, i) => [
        through(before[i * 2]),
        through(before[i * 2 + 1]),
      ]),
    })
  }
  return rounds
}

/** The bracket as plain text, with every match numbered. */
function written(rounds) {
  let number = 0
  let firstOfRound = 1
  return rounds
    .map((round) => {
      const start = number + 1
      const lines = round.matches.map(([a, b], i) => {
        number += 1
        if (b === null) return `${number}. ${a} (bye)`
        // The two matches before this one, in the round before.
        const feeder = firstOfRound + i * 2
        const side = (name, from) => (name === '' ? `Winner of ${from}` : name)
        return `${number}. ${side(a, feeder)} vs ${side(b, feeder + 1)}`
      })
      firstOfRound = start
      return [round.name, ...lines].join('\n')
    })
    .join('\n\n')
}

export function build({ names, order, title }, random) {
  const listed = listItems(names)
  if (listed.length < 2) throw new ToolError('A bracket needs at least two players, one per line.')
  if (listed.length > MOST) {
    throw new ToolError(`A bracket takes up to ${MOST} players; the list has ${listed.length}.`)
  }
  const rounds = makeRounds(order === 'random' ? shuffle(listed, random) : listed)
  return {
    title: title.trim(),
    players: listed.length,
    byes: rounds[0].matches.filter((match) => match[1] === null).length,
    rounds,
    text: written(rounds),
  }
}

const SIX = 'Alice\nBob\nCarol\nDave\nErin\nFrank'

export const examples = [
  {
    values: { names: SIX, order: 'seeded', title: 'Club cup' },
    output: {
      title: 'Club cup',
      players: 6,
      byes: 2,
      rounds: [
        {
          name: 'Quarterfinals',
          matches: [
            ['Alice', null],
            ['Dave', 'Erin'],
            ['Bob', null],
            ['Carol', 'Frank'],
          ],
        },
        {
          name: 'Semifinals',
          matches: [
            ['Alice', ''],
            ['Bob', ''],
          ],
        },
        { name: 'Final', matches: [['', '']] },
      ],
      text: 'Quarterfinals\n1. Alice (bye)\n2. Dave vs Erin\n3. Bob (bye)\n4. Carol vs Frank\n\nSemifinals\n5. Alice vs Winner of 2\n6. Bob vs Winner of 4\n\nFinal\n7. Winner of 5 vs Winner of 6',
    },
  },
  {
    values: { names: 'Alice\nBob\nCarol\nDave' },
    seed: 1,
    output: {
      title: '',
      players: 4,
      byes: 0,
      rounds: [
        {
          name: 'Semifinals',
          matches: [
            ['Alice', 'Bob'],
            ['Carol', 'Dave'],
          ],
        },
        { name: 'Final', matches: [['', '']] },
      ],
      text: 'Semifinals\n1. Alice vs Bob\n2. Carol vs Dave\n\nFinal\n3. Winner of 1 vs Winner of 2',
    },
  },
  {
    values: { names: 'Home\nAway', order: 'seeded' },
    includes: { byes: 0, text: 'Final\n1. Home vs Away' },
  },
]

export const invalid = [
  { values: { names: 'alone' } },
  { values: { names: Array.from({ length: 33 }, (_, i) => `Player ${i + 1}`).join('\n') } },
]
