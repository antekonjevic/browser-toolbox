// Return on ad spend: the revenue each unit of ad money brings in.
import { MONEY, toCents } from '#lib/money/money.js'
import { finite, formatResult } from '#toolkit/format.js'
import { ToolError } from '#toolkit/tool-error.js'

export const inputs = [
  { id: 'revenue', type: 'number', label: 'Revenue from the ads', default: 5000, min: 0 },
  { id: 'spend', type: 'number', label: 'Ad spend', default: 1000, min: 0 },
  {
    id: 'margin',
    type: 'number',
    label: 'Margin before ad costs',
    description: 'Leave 100 to count all revenue as profit.',
    default: 100,
    min: 0,
    max: 100,
    suffix: '%',
  },
]

export const outputs = [
  { id: 'roas', label: 'ROAS', decimals: 2, suffix: ' : 1' },
  { id: 'percent', label: 'ROAS as a percentage', decimals: 1, suffix: '%' },
  { id: 'share', label: 'Ad spend as a share of revenue' },
  { id: 'breakEven', label: 'ROAS that breaks even' },
  { id: 'profit', label: 'Profit after ad spend', ...MONEY },
]

const PERCENT = { decimals: 2, suffix: '%' }
const RATIO = { decimals: 2, suffix: ' : 1' }

export function calculate({ revenue, spend, margin }) {
  if (spend === 0) {
    throw new ToolError('The ad spend must be above 0: a return on no spend has no rate.')
  }
  const roas = finite(revenue / spend)
  return {
    roas,
    percent: roas * 100,
    share: revenue === 0 ? 'None: no revenue' : formatResult(PERCENT, (spend / revenue) * 100),
    breakEven:
      margin === 0 ? 'None: nothing is left to pay for ads' : formatResult(RATIO, 100 / margin),
    profit: toCents((revenue * margin) / 100 - spend),
  }
}

export const examples = [
  {
    values: { revenue: 5000, spend: 1000, margin: 100 },
    results: { roas: 5, percent: 500, share: '20%', breakEven: '1 : 1', profit: 4000 },
  },
  {
    values: { revenue: 5000, spend: 1000, margin: 40 },
    results: { roas: 5, percent: 500, share: '20%', breakEven: '2.5 : 1', profit: 1000 },
  },
  {
    values: { revenue: 1840.5, spend: 730, margin: 25 },
    results: {
      roas: 2.521232876712329,
      percent: 252.1232876712329,
      share: '39.66%',
      breakEven: '4 : 1',
      profit: -269.88,
    },
  },
  {
    values: { revenue: 0, spend: 250, margin: 100 },
    results: { roas: 0, percent: 0, share: 'None: no revenue', breakEven: '1 : 1', profit: -250 },
  },
  {
    values: { revenue: 900, spend: 300, margin: 0 },
    results: {
      roas: 3,
      percent: 300,
      share: '33.33%',
      breakEven: 'None: nothing is left to pay for ads',
      profit: -300,
    },
  },
]

export const invalid = [{ values: { spend: 0 } }, { values: { revenue: 1e300, spend: 1e-300 } }]
