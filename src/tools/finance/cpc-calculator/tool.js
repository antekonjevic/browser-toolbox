// Cost per click: what each click on an ad cost.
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
      { value: 'cpc', label: 'CPC' },
      { value: 'cost', label: 'Cost' },
      { value: 'clicks', label: 'Clicks' },
    ],
    default: 'cpc',
  },
  { id: 'cost', type: 'number', label: 'Cost', default: 250, min: 0, show: known('cost') },
  { id: 'clicks', type: 'number', label: 'Clicks', default: 500, min: 0, show: known('clicks') },
  { id: 'cpc', type: 'number', label: 'CPC', default: 0.5, min: 0, show: known('cpc') },
]

export const outputs = [
  { id: 'cpc', label: 'CPC (cost of one click)', ...MONEY },
  { id: 'cost', label: 'Cost', ...MONEY },
  { id: 'clicks', label: 'Clicks', decimals: 0 },
  { id: 'thousand', label: 'Cost of 1,000 clicks', ...MONEY },
]

const SOLVE = {
  cpc({ cost, clicks }) {
    if (clicks === 0) throw new ToolError('The clicks must be above 0.')
    return { cost, clicks, cpc: cost / clicks }
  },
  cost({ clicks, cpc }) {
    return { cost: toCents(clicks * cpc), clicks, cpc }
  },
  clicks({ cost, cpc }) {
    if (cpc === 0) throw new ToolError('The CPC must be above 0.')
    // Whole clicks: what the cost pays for in full.
    return { cost, clicks: Math.floor(cost / cpc + 1e-9), cpc }
  },
}

export function calculate(values) {
  const result = SOLVE[values.find](values)
  finite(result.cost)
  finite(result.clicks)
  return { ...result, cpc: finite(result.cpc), thousand: finite(result.cpc * 1000) }
}

export const examples = [
  {
    values: { find: 'cpc', cost: 250, clicks: 500 },
    results: { cost: 250, clicks: 500, cpc: 0.5, thousand: 500 },
  },
  {
    values: { find: 'cpc', cost: 1840.5, clicks: 2317 },
    results: { cost: 1840.5, clicks: 2317, cpc: 0.7943461372464393, thousand: 794.3461372464393 },
  },
  {
    values: { find: 'cost', clicks: 500, cpc: 0.5 },
    results: { cost: 250, clicks: 500, cpc: 0.5, thousand: 500 },
  },
  {
    values: { find: 'cost', clicks: 1250, cpc: 1.37 },
    results: { cost: 1712.5, clicks: 1250, cpc: 1.37, thousand: 1370 },
  },
  {
    values: { find: 'clicks', cost: 250, cpc: 0.5 },
    results: { cost: 250, clicks: 500, cpc: 0.5, thousand: 500 },
  },
  {
    values: { find: 'clicks', cost: 100, cpc: 0.3 },
    results: { cost: 100, clicks: 333, cpc: 0.3, thousand: 300 },
  },
  {
    values: { find: 'cpc', cost: 0, clicks: 40 },
    results: { cost: 0, clicks: 40, cpc: 0, thousand: 0 },
  },
]

export const invalid = [
  { values: { find: 'cpc', cost: 5, clicks: 0 } },
  { values: { find: 'clicks', cost: 50, cpc: 0 } },
  { values: { find: 'cpc', cost: 1e308, clicks: 1e-3 } },
  { values: { find: 'cost', clicks: 1e308, cpc: 1e10 } },
  { values: { find: 'clicks', cost: 1e308, cpc: 1e-10 } },
  { values: { find: 'cpc', cost: 1e306, clicks: 1 } },
]
