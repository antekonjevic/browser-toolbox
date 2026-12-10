// The steps of a spacing grid around a size.
import { finite } from '#toolkit/format.js'

export const inputs = [
  { id: 'size', type: 'number', label: 'Size', default: 30, suffix: 'px' },
  { id: 'grid', type: 'number', label: 'Grid step', default: 8, min: 0.01, suffix: 'px' },
  { id: 'root', type: 'number', label: 'Root font size', default: 16, min: 0.01, suffix: 'px' },
]

export const outputs = [
  { id: 'nearest', label: 'Nearest on the grid', decimals: 4, suffix: 'px' },
  { id: 'below', label: 'Step below', decimals: 4, suffix: 'px' },
  { id: 'above', label: 'Step above', decimals: 4, suffix: 'px' },
  { id: 'steps', label: 'Grid steps', decimals: 0 },
  { id: 'rem', label: 'Nearest in rem', decimals: 4, suffix: 'rem' },
  { id: 'off', label: 'The size is off by', decimals: 4, suffix: 'px' },
]

export function calculate({ size, grid, root }) {
  // A size halfway between two steps goes to the larger one.
  const steps = finite(Math.round(size / grid))
  const nearest = steps * grid
  const below = Math.floor(size / grid) * grid
  return {
    nearest,
    below,
    above: below === size ? size : below + grid,
    steps,
    rem: nearest / root,
    off: size - nearest,
  }
}

export const examples = [
  {
    values: { size: 30, grid: 8, root: 16 },
    results: { nearest: 32, below: 24, above: 32, steps: 4, rem: 2, off: -2 },
  },
  {
    values: { size: 24 },
    results: { nearest: 24, below: 24, above: 24, steps: 3, rem: 1.5, off: 0 },
  },
  {
    values: { size: 18, grid: 4 },
    results: { nearest: 20, below: 16, above: 20, steps: 5, rem: 1.25, off: -2 },
  },
  {
    values: { size: -10 },
    results: { nearest: -8, below: -16, above: -8, steps: -1, rem: -0.5, off: -2 },
  },
]
