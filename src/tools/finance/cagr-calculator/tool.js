// The compound annual growth rate between a starting and a final value.
import { finite } from '#toolkit/format.js'
import { ToolError } from '#toolkit/tool-error.js'

export const inputs = [
  { id: 'start', type: 'number', label: 'Starting value', default: 10000, min: 0 },
  { id: 'end', type: 'number', label: 'Final value', default: 20000, min: 0 },
  { id: 'years', type: 'number', label: 'Years between them', default: 5, min: 0 },
]

export const outputs = [
  { id: 'cagr', label: 'Growth a year (CAGR)', decimals: 3, suffix: '%' },
  { id: 'growth', label: 'Growth in all', decimals: 2, suffix: '%' },
  { id: 'multiple', label: 'The final value is', decimals: 3, suffix: ' times the start' },
  { id: 'gain', label: 'Gained or lost', decimals: 2 },
]

export function calculate({ start, end, years }) {
  if (start === 0) {
    throw new ToolError('The starting value must be above 0: growth from nothing has no rate.')
  }
  if (years === 0) throw new ToolError('The years must be above 0.')
  const multiple = finite(end / start)
  return {
    cagr: finite((multiple ** (1 / years) - 1) * 100),
    growth: (multiple - 1) * 100,
    multiple,
    gain: end - start,
  }
}

export const examples = [
  {
    values: { start: 10000, end: 20000, years: 5 },
    results: { cagr: 14.869835499703509, growth: 100, multiple: 2, gain: 10000 },
  },
  {
    values: { start: 1000, end: 1331, years: 3 },
    results: { cagr: 10.000000000000009, growth: 33.099999999999994, multiple: 1.331, gain: 331 },
  },
  {
    values: { start: 50000, end: 42000, years: 2 },
    results: { cagr: -8.348486100883202, growth: -16.000000000000004, multiple: 0.84, gain: -8000 },
  },
  {
    values: { start: 250, end: 1000, years: 7.5 },
    results: { cagr: 20.302503608211666, growth: 300, multiple: 4, gain: 750 },
  },
  {
    values: { start: 800, end: 0, years: 4 },
    results: { cagr: -100, growth: -100, multiple: 0, gain: -800 },
  },
]

export const invalid = [
  { values: { start: 0 } },
  { values: { years: 0 } },
  { values: { start: 1e-300, end: 1e300, years: 1 } },
  { values: { start: 1, end: 1e200, years: 0.001 } },
]
