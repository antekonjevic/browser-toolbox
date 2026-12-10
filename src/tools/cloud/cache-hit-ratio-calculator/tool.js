// The share of requests a cache answers, and what a better share would spare the origin.
import { formatNumber } from '#toolkit/format.js'
import { ToolError } from '#toolkit/tool-error.js'

export const inputs = [
  { id: 'hits', type: 'number', label: 'Cache hits', default: 9000, min: 0 },
  { id: 'misses', type: 'number', label: 'Cache misses', default: 1000, min: 0 },
  {
    id: 'target',
    type: 'number',
    label: 'Target hit ratio',
    default: 95,
    min: 0,
    max: 100,
    suffix: '%',
  },
]

export const outputs = [
  { id: 'ratio', label: 'Cache hit ratio', decimals: 2, suffix: '%' },
  { id: 'missRatio', label: 'Cache miss ratio', decimals: 2, suffix: '%' },
  { id: 'total', label: 'Requests in all' },
  { id: 'perMiss', label: 'Requests served for each one the origin answers' },
  { id: 'targetMisses', label: 'Origin requests at the target ratio', decimals: 0 },
  { id: 'change', label: 'What the target ratio would change', wide: true },
]

const count = (value) => formatNumber(value, 0)

/** What reaching the target does to the origin, as a sentence. */
function changeText(misses, targetMisses, target) {
  const start = `At ${formatNumber(target, 2)}% the origin would answer ${count(targetMisses)} of these requests instead of ${count(misses)}`
  if (misses === 0 || Math.round(targetMisses) === misses) return `${start}.`
  const percent = (Math.abs(targetMisses - misses) / misses) * 100
  return `${start}: ${formatNumber(percent, 1)}% ${targetMisses < misses ? 'fewer' : 'more'}.`
}

export function calculate({ hits, misses, target }) {
  const total = hits + misses
  if (total <= 0) throw new ToolError('Enter the hits and misses: at least one request in all.')
  const targetMisses = (total * (100 - target)) / 100
  return {
    ratio: (hits / total) * 100,
    missRatio: (misses / total) * 100,
    total,
    perMiss: misses === 0 ? 'The origin answers none' : formatNumber(total / misses, 1),
    targetMisses,
    change: changeText(misses, targetMisses, target),
  }
}

export const examples = [
  {
    values: { hits: 9000, misses: 1000, target: 95 },
    results: {
      ratio: 90,
      missRatio: 10,
      total: 10000,
      perMiss: '10',
      targetMisses: 500,
      change: 'At 95% the origin would answer 500 of these requests instead of 1,000: 50% fewer.',
    },
  },
  {
    values: { hits: 84_250, misses: 15_750, target: 90 },
    results: {
      ratio: 84.25,
      missRatio: 15.75,
      total: 100000,
      perMiss: '6.3',
      targetMisses: 10000,
      change:
        'At 90% the origin would answer 10,000 of these requests instead of 15,750: 36.5% fewer.',
    },
  },
  {
    values: { hits: 990, misses: 10, target: 95 },
    results: {
      ratio: 99,
      missRatio: 1,
      total: 1000,
      perMiss: '100',
      targetMisses: 50,
      change: 'At 95% the origin would answer 50 of these requests instead of 10: 400% more.',
    },
  },
  {
    values: { hits: 500, misses: 0, target: 99 },
    results: {
      ratio: 100,
      missRatio: 0,
      total: 500,
      perMiss: 'The origin answers none',
      targetMisses: 5,
      change: 'At 99% the origin would answer 5 of these requests instead of 0.',
    },
  },
  {
    values: { hits: 0, misses: 2500, target: 80 },
    results: {
      ratio: 0,
      missRatio: 100,
      total: 2500,
      perMiss: '1',
      targetMisses: 500,
      change: 'At 80% the origin would answer 500 of these requests instead of 2,500: 80% fewer.',
    },
  },
  {
    values: { hits: 750, misses: 250, target: 75 },
    results: {
      ratio: 75,
      missRatio: 25,
      total: 1000,
      perMiss: '4',
      targetMisses: 250,
      change: 'At 75% the origin would answer 250 of these requests instead of 250.',
    },
  },
]

export const invalid = [{ values: { hits: 0, misses: 0 } }]
