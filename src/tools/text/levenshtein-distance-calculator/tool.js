import { levenshtein } from '#site/levenshtein.js'
import { ToolError } from '#toolkit/tool-error.js'

export const fields = [
  { id: 'first', type: 'textarea', label: 'First text', default: '', rows: 4, wide: false },
  { id: 'second', type: 'textarea', label: 'Second text', default: '', rows: 4, wide: false },
  {
    id: 'ignoreCase',
    type: 'switch',
    label: 'Treat capitals and small letters as the same',
    default: false,
  },
]

export const outputs = [
  { id: 'distance', label: 'Edits needed (distance)' },
  { id: 'similarity', label: 'Similarity', decimals: 1, suffix: '%' },
  { id: 'firstLength', label: 'Characters in the first' },
  { id: 'secondLength', label: 'Characters in the second' },
]

// The work grows with both lengths multiplied; past this the page would freeze.
const MOST_WORK = 25_000_000

export function build({ first, second, ignoreCase }) {
  // Compared by code point, so an emoji or an accented letter is one edit.
  const [a, b] = [first, second].map((text) =>
    Array.from((ignoreCase ? text.toLowerCase() : text).normalize('NFC')),
  )
  if (a.length * b.length > MOST_WORK) {
    throw new ToolError(
      'These texts are too long to compare here: about 5,000 characters each is the most.',
    )
  }
  const distance = first === second ? 0 : levenshtein(a, b)
  const longest = Math.max(a.length, b.length)
  return {
    distance,
    similarity: longest === 0 ? 100 : (1 - distance / longest) * 100,
    firstLength: a.length,
    secondLength: b.length,
  }
}

export const examples = [
  {
    values: { first: 'kitten', second: 'sitting' },
    output: { distance: 3, similarity: 57.14285714285714, firstLength: 6, secondLength: 7 },
  },
  {
    values: { first: 'Résumé 👍🏽', second: 'resume 👍', ignoreCase: true },
    output: { distance: 3, similarity: 66.66666666666667, firstLength: 9, secondLength: 8 },
  },
  {
    values: { first: 'same', second: 'same' },
    output: { distance: 0, similarity: 100, firstLength: 4, secondLength: 4 },
  },
  {
    values: { first: '', second: 'abc' },
    output: { distance: 3, similarity: 0, firstLength: 0, secondLength: 3 },
  },
]

export const invalid = [{ values: { first: 'a'.repeat(6000), second: 'b'.repeat(6000) } }]
