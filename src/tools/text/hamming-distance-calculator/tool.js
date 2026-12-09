import { ToolError } from '#toolkit/tool-error.js'

export const fields = [
  { id: 'first', type: 'textarea', label: 'First text', default: '', rows: 3, wide: false },
  { id: 'second', type: 'textarea', label: 'Second text', default: '', rows: 3, wide: false },
  {
    id: 'ignoreCase',
    type: 'switch',
    label: 'Treat capitals and small letters as the same',
    default: false,
  },
]

export const outputs = [
  { id: 'distance', label: 'Positions that differ (distance)' },
  { id: 'length', label: 'Length' },
  { id: 'similarity', label: 'Positions that match', decimals: 1, suffix: '%' },
  { id: 'positions', label: 'Where they differ' },
]

// A long list of positions says less than the count.
const POSITIONS_SHOWN = 20

export function build({ first, second, ignoreCase }) {
  const [a, b] = [first, second].map((text) =>
    Array.from((ignoreCase ? text.toLowerCase() : text).normalize('NFC')),
  )
  if (a.length !== b.length) {
    throw new ToolError(
      `The Hamming distance needs two texts of the same length. These have ${a.length} and ${b.length} characters; for texts of different lengths, use the Levenshtein distance.`,
    )
  }
  const positions = []
  a.forEach((char, i) => {
    if (char !== b[i]) positions.push(i + 1)
  })
  const shown = positions.slice(0, POSITIONS_SHOWN).join(', ')
  return {
    distance: positions.length,
    length: a.length,
    similarity: a.length === 0 ? 100 : (1 - positions.length / a.length) * 100,
    positions:
      positions.length === 0
        ? 'Nowhere'
        : positions.length > POSITIONS_SHOWN
          ? `${shown} and ${positions.length - POSITIONS_SHOWN} more`
          : shown,
  }
}

export const examples = [
  {
    values: { first: 'karolin', second: 'kathrin' },
    output: { distance: 3, length: 7, similarity: 57.14285714285714, positions: '3, 4, 5' },
  },
  {
    values: { first: '1011101', second: '1001001' },
    output: { distance: 2, length: 7, similarity: 71.42857142857143, positions: '3, 5' },
  },
  {
    values: { first: 'ABC', second: 'abc', ignoreCase: true },
    output: { distance: 0, length: 3, similarity: 100, positions: 'Nowhere' },
  },
  {
    values: { first: '0'.repeat(30), second: '1'.repeat(30) },
    output: {
      distance: 30,
      length: 30,
      similarity: 0,
      positions:
        '1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20 and 10 more',
    },
  },
  {
    values: { first: '', second: '' },
    output: { distance: 0, length: 0, similarity: 100, positions: 'Nowhere' },
  },
]

export const invalid = [{ values: { first: 'short', second: 'longer' } }]
