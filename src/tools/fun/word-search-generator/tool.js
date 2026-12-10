import { listItems } from '#lib/text/lists.js'
import { ToolError } from '#toolkit/tool-error.js'

export const again = 'Shuffle again'

export const fields = [
  {
    id: 'words',
    type: 'textarea',
    label: 'Words (one per line)',
    default: '',
    required: true,
    rows: 6,
  },
  { id: 'title', type: 'text', label: 'Title', default: '', wide: true },
  { id: 'size', type: 'number', label: 'Grid size', default: 12, min: 5, max: 30, integer: true },
  { id: 'diagonal', type: 'switch', label: 'Diagonal words', default: true },
  { id: 'backwards', type: 'switch', label: 'Backwards words', default: false },
]

const MOST = 40
const LATIN = Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ')

/** The words to hide, each with the letters it has in the grid. */
export function readWords(text, size) {
  const words = []
  const seen = new Set()
  for (const label of listItems(text)) {
    const letters = Array.from(label.toUpperCase().replace(/[^\p{L}\p{N}]/gu, ''))
    const key = letters.join('')
    if (key === '' || seen.has(key)) continue
    if (letters.length < 2) {
      throw new ToolError(`“${label}” is too short: a word has at least two letters.`)
    }
    if (letters.length > size) {
      throw new ToolError(
        `“${label}” has ${letters.length} letters and does not fit a grid of ${size} by ${size}. Make the grid larger.`,
      )
    }
    seen.add(key)
    words.push({ label, letters })
  }
  if (words.length === 0) throw new ToolError('Enter at least one word, one per line.')
  if (words.length > MOST) {
    throw new ToolError(`A puzzle takes up to ${MOST} words; the list has ${words.length}.`)
  }
  return words
}

/** The ways a word can run, as steps down and to the right. */
function directions(diagonal, backwards) {
  const forwards = [
    [0, 1],
    [1, 0],
    ...(diagonal
      ? [
          [1, 1],
          [-1, 1],
        ]
      : []),
  ]
  return backwards
    ? [...forwards, ...forwards.map(([down, right]) => [0 - down, 0 - right])]
    : forwards
}

/**
 * Puts every word into an empty grid, the long ones first because they have
 * the fewest places to go. Words may cross where they share a letter. Each
 * word takes one of the places still open to it, chosen at random.
 */
export function place(words, size, ways, random) {
  const grid = new Array(size * size).fill(null)
  const placed = []
  const order = words.toSorted((a, b) => b.letters.length - a.letters.length)
  for (const { label, letters } of order) {
    const reach = letters.length - 1
    const spots = []
    for (const [down, right] of ways) {
      for (let row = 0; row < size; row++) {
        const lastRow = row + down * reach
        if (lastRow < 0 || lastRow >= size) continue
        for (let column = 0; column < size; column++) {
          const lastColumn = column + right * reach
          if (lastColumn < 0 || lastColumn >= size) continue
          const fits = letters.every((letter, i) => {
            const held = grid[(row + down * i) * size + column + right * i]
            return held === null || held === letter
          })
          if (fits) spots.push({ row, column, down, right })
        }
      }
    }
    if (spots.length === 0) {
      throw new ToolError('The words do not all fit. Make the grid larger or take some words out.')
    }
    const spot = spots[random.int(spots.length)]
    letters.forEach((letter, i) => {
      grid[(spot.row + spot.down * i) * size + spot.column + spot.right * i] = letter
    })
    placed.push({ word: label, ...spot, length: letters.length })
  }
  return { grid, placed }
}

export function build({ words, title, size, diagonal, backwards }, random) {
  const list = readWords(words, size)
  const { grid, placed } = place(list, size, directions(diagonal, backwards), random)
  // The rest is filled from the alphabet the words are written in.
  const used = [...new Set(list.flatMap((word) => word.letters))]
  const alphabet = used.every((letter) => LATIN.includes(letter)) ? LATIN : used
  const filled = grid.map((letter) => letter ?? alphabet[random.int(alphabet.length)])
  const cut = (cells) =>
    Array.from({ length: size }, (_, row) => cells.slice(row * size, (row + 1) * size))
  const rows = cut(filled)
  const names = list.map((word) => word.label).sort((a, b) => a.localeCompare(b, 'en'))
  return {
    title: title.trim(),
    size,
    rows,
    answers: cut(grid.map((letter) => letter !== null)),
    words: names,
    placed,
    text: `${rows.map((row) => row.join(' ')).join('\n')}\n\n${names.join('\n')}`,
  }
}

const PETS = 'cat\ndog\nbird\nhorse\nrabbit\nguinea pig'

export const examples = [
  {
    values: { words: PETS, title: 'Pets', size: 10 },
    seed: 1,
    includes: {
      title: 'Pets',
      words: ['bird', 'cat', 'dog', 'guinea pig', 'horse', 'rabbit'],
      text: 'E P I O G G E N U C\nP O O Q T U I H E P\nU M O Q X I C S Q Y\nH O R S E N K N A L\nC D B Z Y E I E K Q\nY Y I D Q A N C A T\nI G R O K P Z M N E\nK M D G K I Z L B W\nV I P X A G C L S E\nJ V I S R A B B I T\n\nbird\ncat\ndog\nguinea pig\nhorse\nrabbit',
    },
  },
  {
    values: { words: 'on\nto', size: 5, diagonal: false, backwards: true },
    seed: 3,
    output: {
      title: '',
      size: 5,
      rows: [
        ['P', 'J', 'O', 'C', 'S'],
        ['L', 'U', 'T', 'F', 'I'],
        ['N', 'O', 'O', 'L', 'X'],
        ['J', 'D', 'G', 'A', 'L'],
        ['U', 'Z', 'B', 'I', 'R'],
      ],
      answers: [
        [false, false, true, false, false],
        [false, false, true, false, false],
        [true, true, false, false, false],
        [false, false, false, false, false],
        [false, false, false, false, false],
      ],
      words: ['on', 'to'],
      placed: [
        { word: 'on', row: 2, column: 1, down: 0, right: -1, length: 2 },
        { word: 'to', row: 1, column: 2, down: -1, right: 0, length: 2 },
      ],
      text: 'P J O C S\nL U T F I\nN O O L X\nJ D G A L\nU Z B I R\n\non\nto',
    },
  },
]

export const invalid = [
  { values: { words: 'a' } },
  { values: { words: '!!!\n–' } },
  { values: { words: 'elephant', size: 5 } },
  { values: { words: Array.from({ length: 41 }, (_, i) => `word${i}`).join('\n') } },
  { values: { words: 'abcde\nfghij\nklmno\npqrst\nuvwxy\nzzzzz', size: 5 } },
]
