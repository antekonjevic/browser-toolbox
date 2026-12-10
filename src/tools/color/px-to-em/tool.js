import { finite } from '#toolkit/format.js'

export const inputs = [
  { id: 'px', type: 'number', label: 'Pixels', default: 24, suffix: 'px' },
  {
    id: 'base',
    type: 'number',
    label: 'Font size of the element',
    default: 16,
    min: 0.01,
    suffix: 'px',
  },
]

export const outputs = [{ id: 'em', label: 'Em', decimals: 4, suffix: 'em' }]

export const calculate = ({ px, base }) => ({ em: finite(px / base) })

export const examples = [
  { values: { px: 24, base: 16 }, results: { em: 1.5 } },
  { values: { px: 12, base: 20 }, results: { em: 0.6 } },
  { values: { px: 10, base: 12 }, results: { em: 10 / 12 } },
]
