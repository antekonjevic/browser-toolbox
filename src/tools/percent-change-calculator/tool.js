import { finite } from '../../lib/format.js'
import { ToolError } from '../../lib/tool-error.js'

export const inputs = [
  { id: 'from', type: 'number', label: 'From', default: 80 },
  { id: 'to', type: 'number', label: 'To', default: 100 },
]

export const outputs = [
  { id: 'change', label: 'Change', decimals: 2, suffix: '%' },
  { id: 'difference', label: 'Difference' },
]

export function calculate({ from, to }) {
  if (from === 0) {
    throw new ToolError('A change from 0 has no percentage. Enter a starting value other than 0.')
  }
  return {
    change: finite(((to - from) / Math.abs(from)) * 100),
    difference: finite(to - from),
  }
}

export const examples = [
  { values: { from: 80, to: 100 }, results: { change: 25, difference: 20 } },
  { values: { from: 100, to: 80 }, results: { change: -20, difference: -20 } },
  { values: { from: -50, to: -25 }, results: { change: 50, difference: 25 } },
]

export const invalid = [{ values: { from: 0, to: 10 } }]
