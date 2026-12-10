import { listItems, shuffle } from '#lib/text/lists.js'
import { ToolError } from '#toolkit/tool-error.js'

export const again = 'Draw again'

export const fields = [
  {
    id: 'names',
    type: 'textarea',
    label: 'Names (one per line)',
    default: '',
    required: true,
    rows: 8,
  },
  {
    id: 'apart',
    type: 'textarea',
    label: 'Pairs that must not draw each other',
    description: 'One pair per line, with a comma between the two names: Alice, Bob.',
    default: '',
    rows: 8,
  },
]

const MOST = 200
// How often a plain shuffle is tried before the draw is worked out step by step.
const TRIES = 50

const same = (name) => name.toLowerCase()

/** The names, and for each of them the people it must not draw (itself among them). */
export function readDraw(names, apart) {
  const people = listItems(names)
  if (people.length < 3) throw new ToolError('A draw needs at least three names, one per line.')
  if (people.length > MOST) {
    throw new ToolError(`A draw takes up to ${MOST} names; the list has ${people.length}.`)
  }
  const numbers = new Map()
  people.forEach((name, i) => {
    if (numbers.has(same(name))) {
      throw new ToolError(
        `“${name}” is on the list twice. Add a last name or an initial to tell them apart.`,
      )
    }
    numbers.set(same(name), i)
  })
  const barred = people.map((_, i) => new Set([i]))
  for (const line of listItems(apart)) {
    const pair = line.split(',').map((name) => name.trim())
    if (pair.length !== 2 || pair.includes('')) {
      throw new ToolError(
        `Write each pair as two names with a comma between them; “${line}” is not.`,
      )
    }
    const [a, b] = pair.map((name) => {
      if (!numbers.has(same(name))) {
        throw new ToolError(`“${name}” in the pair “${line}” is not on the list of names.`)
      }
      return numbers.get(same(name))
    })
    barred[a].add(b)
    barred[b].add(a)
  }
  return { people, barred }
}

/**
 * Who gives to whom: `result[giver]` is the receiver. Plain shuffles are tried
 * first, which makes every allowed draw equally likely. With many pairs kept
 * apart they can all fail; then givers are matched to receivers one by one,
 * moving earlier givers to another receiver where that makes room.
 */
export function drawNames(barred, random) {
  const everyone = barred.map((_, i) => i)
  for (let round = 0; round < TRIES; round++) {
    const order = shuffle(everyone, random)
    if (order.every((receiver, giver) => !barred[giver].has(receiver))) return order
  }
  const choices = barred.map((set) =>
    shuffle(
      everyone.filter((receiver) => !set.has(receiver)),
      random,
    ),
  )
  const giverOf = new Array(barred.length).fill(-1)
  const settle = (giver, tried) => {
    for (const receiver of choices[giver]) {
      if (tried.has(receiver)) continue
      tried.add(receiver)
      if (giverOf[receiver] === -1 || settle(giverOf[receiver], tried)) {
        giverOf[receiver] = giver
        return true
      }
    }
    return false
  }
  for (const giver of shuffle(everyone, random)) {
    if (!settle(giver, new Set())) {
      throw new ToolError(
        'No draw is possible with these pairs kept apart. Take some of the pairs out.',
      )
    }
  }
  const result = []
  giverOf.forEach((giver, receiver) => {
    result[giver] = receiver
  })
  return result
}

export function build({ names, apart }, random) {
  const { people, barred } = readDraw(names, apart)
  const receivers = drawNames(barred, random)
  const pairs = people.map((giver, i) => ({ giver, receiver: people[receivers[i]] }))
  return {
    pairs,
    text: pairs.map(({ giver, receiver }) => `${giver} gives to ${receiver}`).join('\n'),
  }
}

export const examples = [
  {
    values: { names: 'Alice\nBob\nCarol\nDave\nErin' },
    seed: 1,
    output: {
      pairs: [
        { giver: 'Alice', receiver: 'Carol' },
        { giver: 'Bob', receiver: 'Dave' },
        { giver: 'Carol', receiver: 'Bob' },
        { giver: 'Dave', receiver: 'Erin' },
        { giver: 'Erin', receiver: 'Alice' },
      ],
      text: 'Alice gives to Carol\nBob gives to Dave\nCarol gives to Bob\nDave gives to Erin\nErin gives to Alice',
    },
  },
  // Two couples: nobody draws their own partner.
  {
    values: { names: 'Alice\nBob\nCarol\nDave', apart: 'alice, bob\nCarol,Dave' },
    seed: 2,
    includes: {
      text: 'Alice gives to Dave\nBob gives to Carol\nCarol gives to Bob\nDave gives to Alice',
    },
  },
]

export const invalid = [
  { values: { names: 'Alice\nBob' } },
  { values: { names: 'Alice\nBob\nalice' } },
  { values: { names: Array.from({ length: 201 }, (_, i) => `Guest ${i}`).join('\n') } },
  { values: { names: 'Alice\nBob\nCarol', apart: 'Alice' } },
  { values: { names: 'Alice\nBob\nCarol', apart: 'Alice, Bob, Carol' } },
  { values: { names: 'Alice\nBob\nCarol', apart: 'Alice,' } },
  { values: { names: 'Alice\nBob\nCarol', apart: 'Alice, Zoe' } },
  // Alice may draw nobody.
  { values: { names: 'Alice\nBob\nCarol', apart: 'Alice, Bob\nAlice, Carol' } },
]
