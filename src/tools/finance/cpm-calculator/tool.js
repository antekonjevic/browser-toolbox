// Cost per mille: what a thousand impressions cost.
import { MONEY, toCents } from '#lib/money/money.js'
import { finite } from '#toolkit/format.js'
import { ToolError } from '#toolkit/tool-error.js'

const known = (id) => (values) => values.find !== id

export const inputs = [
  {
    id: 'find',
    type: 'segmented',
    label: 'Find',
    data: [
      { value: 'cpm', label: 'CPM' },
      { value: 'cost', label: 'Cost' },
      { value: 'impressions', label: 'Impressions' },
    ],
    default: 'cpm',
  },
  { id: 'cost', type: 'number', label: 'Cost', default: 250, min: 0, show: known('cost') },
  {
    id: 'impressions',
    type: 'number',
    label: 'Impressions',
    default: 100000,
    min: 0,
    show: known('impressions'),
  },
  { id: 'cpm', type: 'number', label: 'CPM', default: 2.5, min: 0, show: known('cpm') },
]

export const outputs = [
  { id: 'cpm', label: 'CPM (cost of 1,000 impressions)', ...MONEY },
  { id: 'cost', label: 'Cost', ...MONEY },
  { id: 'impressions', label: 'Impressions', decimals: 0 },
  { id: 'one', label: 'Cost of one impression', significant: 4 },
]

const SOLVE = {
  cpm({ cost, impressions }) {
    if (impressions === 0) throw new ToolError('The impressions must be above 0.')
    return { cost, impressions, cpm: (cost / impressions) * 1000 }
  },
  cost({ impressions, cpm }) {
    return { cost: toCents((impressions / 1000) * cpm), impressions, cpm }
  },
  impressions({ cost, cpm }) {
    if (cpm === 0) throw new ToolError('The CPM must be above 0.')
    // Whole impressions: what the cost pays for in full.
    return { cost, impressions: Math.floor((cost / cpm) * 1000 + 1e-9), cpm }
  },
}

export function calculate(values) {
  const result = SOLVE[values.find](values)
  finite(result.cost)
  finite(result.impressions)
  return { ...result, cpm: finite(result.cpm), one: result.cpm / 1000 }
}

export const examples = [
  {
    values: { find: 'cpm', cost: 250, impressions: 100000 },
    results: { cost: 250, impressions: 100000, cpm: 2.5, one: 0.0025 },
  },
  {
    values: { find: 'cpm', cost: 1840.5, impressions: 263400 },
    results: {
      cost: 1840.5,
      impressions: 263400,
      cpm: 6.9874715261958995,
      one: 0.0069874715261959,
    },
  },
  {
    values: { find: 'cost', impressions: 100000, cpm: 2.5 },
    results: { cost: 250, impressions: 100000, cpm: 2.5, one: 0.0025 },
  },
  {
    values: { find: 'cost', impressions: 45500, cpm: 7.8 },
    results: { cost: 354.9, impressions: 45500, cpm: 7.8, one: 0.0078 },
  },
  {
    values: { find: 'impressions', cost: 250, cpm: 2.5 },
    results: { cost: 250, impressions: 100000, cpm: 2.5, one: 0.0025 },
  },
  {
    values: { find: 'impressions', cost: 100, cpm: 6.4 },
    results: { cost: 100, impressions: 15625, cpm: 6.4, one: 0.0064 },
  },
  {
    values: { find: 'cpm', cost: 0, impressions: 5000 },
    results: { cost: 0, impressions: 5000, cpm: 0, one: 0 },
  },
]

export const invalid = [
  { values: { find: 'cpm', cost: 5, impressions: 0 } },
  { values: { find: 'impressions', cost: 50, cpm: 0 } },
  { values: { find: 'cpm', cost: 1e308, impressions: 1e-3 } },
  { values: { find: 'cost', impressions: 1e308, cpm: 1e10 } },
  { values: { find: 'impressions', cost: 1e308, cpm: 1e-10 } },
]
