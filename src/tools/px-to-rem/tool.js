import { finite } from '../../lib/format.js'

export const inputs = [
  { id: 'px', type: 'number', label: 'Pixels', default: 24, suffix: 'px' },
  { id: 'base', type: 'number', label: 'Root font size', default: 16, min: 0.01, suffix: 'px' },
]

export const outputs = [{ id: 'rem', label: 'Rem', decimals: 4, suffix: 'rem' }]

export const calculate = ({ px, base }) => ({ rem: finite(px / base) })

export const examples = [
  { values: { px: 24, base: 16 }, results: { rem: 1.5 } },
  { values: { px: 10, base: 16 }, results: { rem: 0.625 } },
  { values: { px: 18, base: 12 }, results: { rem: 1.5 } },
]
