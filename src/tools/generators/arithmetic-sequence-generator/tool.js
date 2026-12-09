import { SEPARATOR_FIELD, arithmeticSequence } from '#lib/math/sequences.js'

export const outputLabel = 'Sequence'

export const options = [
  { id: 'first', type: 'number', label: 'First term', default: 1 },
  { id: 'difference', type: 'number', label: 'Common difference', default: 2 },
  {
    id: 'terms',
    type: 'number',
    label: 'Number of terms',
    default: 10,
    min: 1,
    max: 1000,
    integer: true,
  },
  SEPARATOR_FIELD,
]

// The sequence depends only on the options: there is nothing to draw again.
export const again = false

export const generate = arithmeticSequence

export const examples = [
  {
    options: { first: 1, difference: 2, terms: 10 },
    seed: 1,
    output: '1, 3, 5, 7, 9, 11, 13, 15, 17, 19',
    pattern: /^1, 3, 5, 7, 9, 11, 13, 15, 17, 19$/,
  },
  {
    options: { first: 100, difference: -12.5, terms: 5, separator: 'space' },
    seed: 1,
    output: '100 87.5 75 62.5 50',
    pattern: /^100 87\.5 75 62\.5 50$/,
  },
]

export const invalid = [{ options: { first: 1e308, difference: 1e308, terms: 5 } }]
