// How many units have to be sold before the costs are covered.
import { MONEY, toCents } from '#lib/money/money.js'
import { finite } from '#toolkit/format.js'
import { ToolError } from '#toolkit/tool-error.js'

export const inputs = [
  { id: 'fixed', type: 'number', label: 'Fixed costs', default: 10000, min: 0 },
  { id: 'price', type: 'number', label: 'Price of a unit', default: 50, min: 0 },
  { id: 'variable', type: 'number', label: 'Variable cost of a unit', default: 30, min: 0 },
  { id: 'target', type: 'number', label: 'Profit to reach (0 to break even)', default: 0, min: 0 },
]

export const outputs = [
  { id: 'units', label: 'Units to sell, rounded up', decimals: 0 },
  { id: 'exact', label: 'Units before rounding', decimals: 2 },
  { id: 'sales', label: 'Sales at that point', ...MONEY },
  { id: 'each', label: 'Each unit brings in', ...MONEY },
  { id: 'ratio', label: 'Share of the price that is left', decimals: 2, suffix: '%' },
]

export function calculate({ fixed, price, variable, target }) {
  if (price <= variable) {
    throw new ToolError(
      'The price must be above the variable cost. Otherwise every sale loses money and the costs are never covered.',
    )
  }
  const each = price - variable
  const exact = finite((fixed + target) / each)
  // A hair under a whole number is that number: 500, not 501.
  const units = Math.ceil(exact - 1e-9)
  return {
    units,
    exact,
    sales: toCents(finite(exact * price)),
    each: toCents(each),
    ratio: (each / price) * 100,
  }
}

export const examples = [
  {
    values: { fixed: 10000, price: 50, variable: 30, target: 0 },
    results: { units: 500, exact: 500, sales: 25000, each: 20, ratio: 40 },
  },
  {
    values: { fixed: 10000, price: 50, variable: 30, target: 5000 },
    results: { units: 750, exact: 750, sales: 37500, each: 20, ratio: 40 },
  },
  {
    values: { fixed: 2500, price: 19.99, variable: 7.4 },
    results: {
      units: 199,
      exact: 198.57029388403498,
      sales: 3969.42,
      each: 12.59,
      ratio: 62.98149074537268,
    },
  },
  {
    values: { fixed: 0, price: 10, variable: 4 },
    results: { units: 0, exact: 0, sales: 0, each: 6, ratio: 60 },
  },
  {
    values: { fixed: 1200, price: 0.3, variable: 0.1 },
    results: {
      units: 6000,
      exact: 6000.000000000001,
      sales: 1800,
      each: 0.2,
      ratio: 66.66666666666666,
    },
  },
]

export const invalid = [
  { values: { price: 30, variable: 30 } },
  { values: { price: 20, variable: 30 } },
  { values: { fixed: 1e308, price: 1e-300, variable: 0 } },
  { values: { fixed: 1e300, price: 1e10, variable: 1e10 - 1 } },
]
