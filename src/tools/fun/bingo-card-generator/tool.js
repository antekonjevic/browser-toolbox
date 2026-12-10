import { listItems, shuffle } from '#lib/text/lists.js'
import { ToolError } from '#toolkit/tool-error.js'

export const again = 'New cards'

export const fields = [
  {
    id: 'kind',
    type: 'segmented',
    label: 'Fill the cards with',
    data: [
      { value: 'numbers', label: 'Numbers 1 to 75' },
      { value: 'words', label: 'Your words' },
    ],
    default: 'numbers',
    wide: true,
  },
  {
    id: 'words',
    type: 'textarea',
    label: 'Words (one per line)',
    default: '',
    required: true,
    rows: 6,
    show: (values) => values.kind === 'words',
  },
  {
    id: 'cards',
    type: 'number',
    label: 'Number of cards',
    default: 4,
    min: 1,
    max: 40,
    integer: true,
  },
  { id: 'title', type: 'text', label: 'Title', default: 'BINGO' },
  { id: 'free', type: 'switch', label: 'Free middle square', default: true },
]

export const FREE = 'FREE'
const LETTERS = ['B', 'I', 'N', 'G', 'O']
const MIDDLE = 12

/** A classic card: five numbers from 1 to 15 under B, from 16 to 30 under I, and so on. */
function numberCard(random) {
  const columns = LETTERS.map((_, column) =>
    shuffle(
      Array.from({ length: 15 }, (_, i) => String(column * 15 + i + 1)),
      random,
    ).slice(0, 5),
  )
  return Array.from({ length: 25 }, (_, square) => columns[square % 5][Math.floor(square / 5)])
}

/** The 25 squares of each card, row by row. */
function squares({ kind, words, cards, free }, random) {
  if (kind === 'numbers') return Array.from({ length: cards }, () => numberCard(random))
  const items = [...new Set(listItems(words))]
  const needed = free ? 24 : 25
  if (items.length < needed) {
    throw new ToolError(
      `A card has ${needed} squares to fill; the list has ${items.length} ${items.length === 1 ? 'word' : 'words'}. Add more, one per line.`,
    )
  }
  return Array.from({ length: cards }, () => {
    const drawn = shuffle(items, random).slice(0, needed)
    // The middle square stays open for the free one.
    return free ? drawn.toSpliced(MIDDLE, 0, null) : drawn
  })
}

export function build(values, random) {
  const cards = squares(values, random).map((card) => {
    const filled = values.free ? card.with(MIDDLE, FREE) : card
    return Array.from({ length: 5 }, (_, row) => filled.slice(row * 5, row * 5 + 5))
  })
  const header = values.kind === 'numbers' ? LETTERS : null
  return {
    title: values.title.trim(),
    header,
    cards,
    text: cards
      .map((card) => [...(header ? [header] : []), ...card].map((row) => row.join('\t')).join('\n'))
      .join('\n\n'),
  }
}

const WORDS = Array.from({ length: 26 }, (_, i) => `w${i + 1}`).join('\n')

export const examples = [
  {
    values: { cards: 1 },
    seed: 1,
    output: {
      title: 'BINGO',
      header: ['B', 'I', 'N', 'G', 'O'],
      cards: [
        [
          ['8', '24', '42', '50', '67'],
          ['13', '27', '44', '51', '70'],
          ['3', '22', 'FREE', '56', '62'],
          ['6', '26', '45', '48', '69'],
          ['1', '29', '32', '58', '63'],
        ],
      ],
      text: 'B\tI\tN\tG\tO\n8\t24\t42\t50\t67\n13\t27\t44\t51\t70\n3\t22\tFREE\t56\t62\n6\t26\t45\t48\t69\n1\t29\t32\t58\t63',
    },
  },
  {
    values: { kind: 'words', words: WORDS, cards: 1, free: false, title: ' Baby shower ' },
    seed: 2,
    output: {
      title: 'Baby shower',
      header: null,
      cards: [
        [
          ['w11', 'w20', 'w3', 'w5', 'w1'],
          ['w26', 'w25', 'w16', 'w18', 'w23'],
          ['w15', 'w8', 'w2', 'w6', 'w24'],
          ['w12', 'w22', 'w19', 'w4', 'w7'],
          ['w10', 'w14', 'w17', 'w21', 'w13'],
        ],
      ],
      text: 'w11\tw20\tw3\tw5\tw1\nw26\tw25\tw16\tw18\tw23\nw15\tw8\tw2\tw6\tw24\nw12\tw22\tw19\tw4\tw7\nw10\tw14\tw17\tw21\tw13',
    },
  },
  {
    values: { kind: 'words', words: WORDS, cards: 2 },
    seed: 2,
    includes: {
      text: 'w11\tw20\tw3\tw5\tw1\nw26\tw25\tw16\tw18\tw23\nw15\tw8\tFREE\tw2\tw6\nw24\tw12\tw22\tw19\tw4\nw7\tw10\tw14\tw17\tw21\n\nw1\tw8\tw20\tw6\tw14\nw11\tw21\tw24\tw12\tw9\nw13\tw7\tFREE\tw2\tw5\nw10\tw18\tw22\tw16\tw4\nw17\tw26\tw25\tw15\tw19',
    },
  },
]

export const invalid = [
  { values: { kind: 'words', words: 'only\nthree\nwords' } },
  { values: { kind: 'words', words: 'one' } },
  // 24 different words are enough only with a free square; repeats do not count.
  {
    values: {
      kind: 'words',
      words: `${WORDS.split('\n').slice(0, 24).join('\n')}\nw1\nw2`,
      free: false,
    },
  },
]
