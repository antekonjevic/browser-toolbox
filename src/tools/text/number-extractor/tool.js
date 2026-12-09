import { foundList } from '#lib/text/extract.js'

export const inputLabel = 'Text'
export const outputLabel = 'Numbers'

export const options = [
  {
    id: 'notation',
    type: 'select',
    label: 'Numbers are written as',
    data: [
      { value: 'point', label: '1,234.56 (point for decimals)' },
      { value: 'comma', label: '1.234,56 (comma for decimals)' },
    ],
    default: 'point',
  },
  { id: 'plain', type: 'switch', label: 'Remove thousands separators', default: true },
  { id: 'unique', type: 'switch', label: 'Leave out repeats', default: false },
  { id: 'sort', type: 'switch', label: 'Sort from smallest to largest', default: false },
]

// A minus sign counts only at the start of a number: "2026-12-08" holds no negatives.
const PATTERNS = {
  point: /(?:(?<![\p{L}\p{N}])-)?(?:\d{1,3}(?:,\d{3})+(?!\d)|\d+)(?:\.\d+)?/gu,
  comma: /(?:(?<![\p{L}\p{N}])-)?(?:\d{1,3}(?:\.\d{3})+(?!\d)|\d+)(?:,\d+)?/gu,
}

/** The numbers in a text: as written, without separators, and as a value. */
export function findNumbers(text, notation) {
  const [group, decimal] = notation === 'point' ? [',', '.'] : ['.', ',']
  return (text.match(PATTERNS[notation]) ?? []).map((written) => {
    const plain = written.replaceAll(group, '')
    return { written, plain, value: Number(plain.replace(decimal, '.')) }
  })
}

export function run(input, { notation, plain, unique, sort }) {
  let numbers = findNumbers(input, notation)
  if (sort) numbers = numbers.sort((a, b) => a.value - b.value)
  const items = numbers.map((number) => (plain ? number.plain : number.written))
  return foundList(items, { unique, sort: false }, 'There is no number in this text.').join('\n')
}

export const examples = [
  {
    input:
      'Order 1042: 3 chairs at $49.99 and 12 lamps, total 1,249.85. Balance: -20.50 (room B12).',
    output: '1042\n3\n49.99\n12\n1249.85\n-20.50\n12',
  },
  {
    input: 'Preis: 1.249,85 EUR, Rabatt -5,5 %, Menge 3',
    options: { notation: 'comma', plain: false },
    output: '1.249,85\n-5,5\n3',
  },
  {
    input: 'Scores: 7, 12, 7, 3.5 and 12',
    options: { unique: true, sort: true },
    output: '3.5\n7\n12',
  },
]

export const invalid = ['No digits here.']
