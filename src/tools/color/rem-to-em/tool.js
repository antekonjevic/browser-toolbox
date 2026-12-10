import { finite } from '#toolkit/format.js'

export const inputs = [
  { id: 'rem', type: 'number', label: 'Rem', default: 1.5, suffix: 'rem' },
  { id: 'root', type: 'number', label: 'Root font size', default: 16, min: 0.01, suffix: 'px' },
  {
    id: 'base',
    type: 'number',
    label: 'Font size of the element',
    default: 20,
    min: 0.01,
    suffix: 'px',
  },
]

export const outputs = [
  { id: 'em', label: 'Em', decimals: 4, suffix: 'em' },
  { id: 'px', label: 'Pixels', decimals: 4, suffix: 'px' },
]

export function calculate({ rem, root, base }) {
  const px = finite(rem * root)
  return { em: finite(px / base), px }
}

export const examples = [
  { values: { rem: 1.5, root: 16, base: 20 }, results: { em: 1.2, px: 24 } },
  { values: { rem: 1, root: 16, base: 16 }, results: { em: 1, px: 16 } },
  { values: { rem: 2, root: 10, base: 16 }, results: { em: 1.25, px: 20 } },
]
