import { finite } from '#toolkit/format.js'

export const inputs = [
  { id: 'em', type: 'number', label: 'Em', default: 1.5, suffix: 'em' },
  {
    id: 'base',
    type: 'number',
    label: 'Font size of the element',
    default: 16,
    min: 0.01,
    suffix: 'px',
  },
]

export const outputs = [{ id: 'px', label: 'Pixels', decimals: 4, suffix: 'px' }]

export const calculate = ({ em, base }) => ({ px: finite(em * base) })

export const examples = [
  { values: { em: 1.5, base: 16 }, results: { px: 24 } },
  { values: { em: 0.6, base: 20 }, results: { px: 12 } },
  { values: { em: 2, base: 14 }, results: { px: 28 } },
]
