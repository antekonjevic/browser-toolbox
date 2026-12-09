import { SEPARATOR_FIELD, geometricSequence } from '#lib/math/sequences.js'

export const outputLabel = 'Sequence'

export const options = [
  { id: 'first', type: 'number', label: 'First term', default: 1 },
  { id: 'ratio', type: 'number', label: 'Common ratio', default: 2 },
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

export const generate = geometricSequence

export const examples = [
  {
    options: { first: 1, ratio: 2, terms: 10 },
    seed: 1,
    output: '1, 2, 4, 8, 16, 32, 64, 128, 256, 512',
    pattern: /^1, 2, 4, 8, 16, 32, 64, 128, 256, 512$/,
  },
  {
    options: { first: 81, ratio: 1 / 3, terms: 5, separator: 'space' },
    seed: 1,
    output: '81 27 9 3 1',
    pattern: /^81 27 9 3 1$/,
  },
]

export const invalid = [{ options: { first: 1, ratio: 10, terms: 400 } }]
