import { finite } from '#toolkit/format.js'

export const inputs = [
  { id: 'rem', type: 'number', label: 'Rem', default: 1.5, suffix: 'rem' },
  { id: 'base', type: 'number', label: 'Root font size', default: 16, min: 0.01, suffix: 'px' },
]

export const outputs = [{ id: 'px', label: 'Pixels', decimals: 4, suffix: 'px' }]

export const calculate = ({ rem, base }) => ({ px: finite(rem * base) })

export const examples = [
  { values: { rem: 1.5, base: 16 }, results: { px: 24 } },
  { values: { rem: 0.625, base: 16 }, results: { px: 10 } },
  { values: { rem: -2, base: 10 }, results: { px: -20 } },
]
