// Click-through rate: the share of impressions that were clicked.
import { finite, formatResult } from '#toolkit/format.js'
import { ToolError } from '#toolkit/tool-error.js'

const known = (id) => (values) => values.find !== id

export const inputs = [
  {
    id: 'find',
    type: 'segmented',
    label: 'Find',
    data: [
      { value: 'ctr', label: 'CTR' },
      { value: 'clicks', label: 'Clicks' },
      { value: 'impressions', label: 'Impressions' },
    ],
    default: 'ctr',
  },
  { id: 'clicks', type: 'number', label: 'Clicks', default: 50, min: 0, show: known('clicks') },
  {
    id: 'impressions',
    type: 'number',
    label: 'Impressions',
    default: 2000,
    min: 0,
    show: known('impressions'),
  },
  {
    id: 'ctr',
    type: 'number',
    label: 'CTR',
    default: 2.5,
    min: 0,
    max: 100,
    suffix: '%',
    show: known('ctr'),
  },
]

export const outputs = [
  { id: 'ctr', label: 'CTR (clicks as a share of impressions)', decimals: 3, suffix: '%' },
  { id: 'clicks', label: 'Clicks', decimals: 1 },
  { id: 'impressions', label: 'Impressions', decimals: 0 },
  { id: 'every', label: 'One click every' },
]

const SOLVE = {
  ctr({ clicks, impressions }) {
    if (impressions === 0) throw new ToolError('The impressions must be above 0.')
    if (clicks > impressions) {
      throw new ToolError('There are more clicks than impressions. Check the two numbers.')
    }
    return { clicks, impressions, ctr: (clicks / impressions) * 100 }
  },
  clicks({ impressions, ctr }) {
    return { clicks: (impressions * ctr) / 100, impressions, ctr }
  },
  impressions({ clicks, ctr }) {
    if (ctr === 0) throw new ToolError('The CTR must be above 0: at 0% no click ever comes.')
    return { clicks, impressions: (clicks / ctr) * 100, ctr }
  },
}

const EVERY = { decimals: 1, suffix: ' impressions' }

export function calculate(values) {
  const result = SOLVE[values.find](values)
  finite(result.clicks)
  finite(result.impressions)
  return {
    ...result,
    every:
      result.clicks === 0
        ? 'Never: no clicks'
        : formatResult(EVERY, result.impressions / result.clicks),
  }
}

export const examples = [
  {
    values: { find: 'ctr', clicks: 50, impressions: 2000 },
    results: { clicks: 50, impressions: 2000, ctr: 2.5, every: '40 impressions' },
  },
  {
    values: { find: 'ctr', clicks: 137, impressions: 48210 },
    results: {
      clicks: 137,
      impressions: 48210,
      ctr: 0.2841734080066376,
      every: '351.9 impressions',
    },
  },
  {
    values: { find: 'ctr', clicks: 0, impressions: 900 },
    results: { clicks: 0, impressions: 900, ctr: 0, every: 'Never: no clicks' },
  },
  {
    values: { find: 'clicks', impressions: 2000, ctr: 2.5 },
    results: { clicks: 50, impressions: 2000, ctr: 2.5, every: '40 impressions' },
  },
  {
    values: { find: 'clicks', impressions: 125000, ctr: 0.35 },
    results: { clicks: 437.5, impressions: 125000, ctr: 0.35, every: '285.7 impressions' },
  },
  {
    values: { find: 'impressions', clicks: 50, ctr: 2.5 },
    results: { clicks: 50, impressions: 2000, ctr: 2.5, every: '40 impressions' },
  },
  {
    values: { find: 'impressions', clicks: 300, ctr: 1.2 },
    results: { clicks: 300, impressions: 25000, ctr: 1.2, every: '83.3 impressions' },
  },
]

export const invalid = [
  { values: { find: 'ctr', clicks: 5, impressions: 0 } },
  { values: { find: 'ctr', clicks: 50, impressions: 20 } },
  { values: { find: 'impressions', clicks: 50, ctr: 0 } },
  { values: { find: 'clicks', impressions: 1e308, ctr: 1e3 } },
  { values: { find: 'impressions', clicks: 1e308, ctr: 1e-3 } },
]
