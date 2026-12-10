// Return on investment: the gain as a share of what was put in, and by the year.
import { MONEY, toCents } from '#lib/money/money.js'
import { finite, formatResult } from '#toolkit/format.js'
import { ToolError } from '#toolkit/tool-error.js'

export const inputs = [
  { id: 'invested', type: 'number', label: 'Amount invested', default: 10000, min: 0 },
  { id: 'returned', type: 'number', label: 'Amount returned', default: 12500, min: 0 },
  { id: 'years', type: 'number', label: 'Years held (0 to leave out)', default: 0, min: 0 },
]

export const outputs = [
  { id: 'roi', label: 'ROI', decimals: 2, suffix: '%' },
  { id: 'gain', label: 'Gain or loss', ...MONEY },
  { id: 'yearly', label: 'ROI a year, compounded' },
  { id: 'multiple', label: 'Returned for each 1 invested', decimals: 3 },
]

const PERCENT = { decimals: 2, suffix: '%' }

export function calculate({ invested, returned, years }) {
  if (invested === 0) {
    throw new ToolError('The amount invested must be above 0: a return on nothing has no rate.')
  }
  const multiple = finite(returned / invested)
  return {
    roi: (multiple - 1) * 100,
    gain: toCents(returned - invested),
    yearly:
      years === 0
        ? 'Give the years held'
        : formatResult(PERCENT, finite((multiple ** (1 / years) - 1) * 100)),
    multiple,
  }
}

export const examples = [
  {
    values: { invested: 10000, returned: 12500, years: 0 },
    results: { roi: 25, gain: 2500, yearly: 'Give the years held', multiple: 1.25 },
  },
  {
    values: { invested: 10000, returned: 12500, years: 3 },
    results: { roi: 25, gain: 2500, yearly: '7.72%', multiple: 1.25 },
  },
  {
    values: { invested: 5000, returned: 4200, years: 2 },
    results: { roi: -16.000000000000004, gain: -800, yearly: '-8.35%', multiple: 0.84 },
  },
  {
    values: { invested: 1500, returned: 6000, years: 0.5 },
    results: { roi: 300, gain: 4500, yearly: '1,500%', multiple: 4 },
  },
  {
    values: { invested: 800, returned: 0, years: 1 },
    results: { roi: -100, gain: -800, yearly: '-100%', multiple: 0 },
  },
]

export const invalid = [
  { values: { invested: 0 } },
  { values: { invested: 1e-300, returned: 1e300 } },
  { values: { invested: 1, returned: 1e200, years: 0.001 } },
]
