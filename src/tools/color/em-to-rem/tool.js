import { finite } from '#toolkit/format.js'

export const inputs = [
  { id: 'em', type: 'number', label: 'Em', default: 1.2, suffix: 'em' },
  {
    id: 'base',
    type: 'number',
    label: 'Font size of the element',
    default: 20,
    min: 0.01,
    suffix: 'px',
  },
  { id: 'root', type: 'number', label: 'Root font size', default: 16, min: 0.01, suffix: 'px' },
]

export const outputs = [
  { id: 'rem', label: 'Rem', decimals: 4, suffix: 'rem' },
  { id: 'px', label: 'Pixels', decimals: 4, suffix: 'px' },
]

export function calculate({ em, base, root }) {
  const px = finite(em * base)
  return { rem: finite(px / root), px }
}

export const examples = [
  { values: { em: 1.2, base: 20, root: 16 }, results: { rem: 1.5, px: 24 } },
  { values: { em: 1, base: 16, root: 16 }, results: { rem: 1, px: 16 } },
  { values: { em: 1.25, base: 16, root: 10 }, results: { rem: 2, px: 20 } },
]
