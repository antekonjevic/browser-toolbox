// Profit margin from cost and price, or the price or cost that gives a margin.
import { MONEY } from '#lib/money/money.js'
import { fromCostAndMargin, fromCostAndPrice, fromPriceAndMargin } from '#lib/money/pricing.js'
import { finite, formatResult } from '#toolkit/format.js'
import { ToolError } from '#toolkit/tool-error.js'

const known =
  (...modes) =>
  (values) =>
    modes.includes(values.know)

export const inputs = [
  {
    id: 'know',
    // Three long choices: side by side they are wider than a phone.
    type: 'select',
    label: 'I know',
    data: [
      { value: 'both', label: 'Cost and price' },
      { value: 'cost', label: 'Cost and margin' },
      { value: 'price', label: 'Price and margin' },
    ],
    default: 'both',
  },
  { id: 'cost', type: 'number', label: 'Cost', default: 60, min: 0, show: known('both', 'cost') },
  {
    id: 'price',
    type: 'number',
    label: 'Selling price',
    default: 100,
    min: 0,
    show: known('both', 'price'),
  },
  {
    id: 'margin',
    type: 'number',
    label: 'Margin, the profit as a share of the price',
    default: 40,
    suffix: '%',
    show: known('cost', 'price'),
  },
]

export const outputs = [
  { id: 'margin', label: 'Margin (profit as a share of the price)', decimals: 2, suffix: '%' },
  { id: 'profit', label: 'Profit', ...MONEY },
  { id: 'price', label: 'Selling price', ...MONEY },
  { id: 'cost', label: 'Cost', ...MONEY },
  { id: 'markup', label: 'Markup (profit as a share of the cost)' },
]

const PERCENT = { decimals: 2, suffix: '%' }

export function calculate({ know, cost, price, margin }) {
  if (know === 'cost') return checked(fromCostAndMargin(cost, margin))
  if (know === 'price') return checked(fromPriceAndMargin(price, margin))
  if (price === 0) throw new ToolError('The selling price must be above 0 to have a margin.')
  const result = fromCostAndPrice(cost, price)
  return withMarkup(result)
}

function checked(result) {
  finite(result.price)
  finite(result.cost)
  return withMarkup(result)
}

/** The markup as text: with nothing spent there is none to name. */
function withMarkup(result) {
  const markup =
    result.markup === null ? 'None: the cost is 0' : formatResult(PERCENT, finite(result.markup))
  return { ...result, markup }
}

export const examples = [
  {
    values: { know: 'both', cost: 60, price: 100 },
    results: { cost: 60, price: 100, profit: 40, margin: 40, markup: '66.67%' },
  },
  {
    values: { know: 'both', cost: 12.4, price: 19.99 },
    results: {
      cost: 12.4,
      price: 19.99,
      profit: 7.59,
      margin: 37.968984492246115,
      markup: '61.21%',
    },
  },
  {
    values: { know: 'both', cost: 10, price: 8 },
    results: { cost: 10, price: 8, profit: -2, margin: -25, markup: '-20%' },
  },
  {
    values: { know: 'both', cost: 0, price: 25 },
    results: { cost: 0, price: 25, profit: 25, margin: 100, markup: 'None: the cost is 0' },
  },
  {
    values: { know: 'cost', cost: 60, margin: 40 },
    results: { cost: 60, price: 100, profit: 40, margin: 40, markup: '66.67%' },
  },
  {
    values: { know: 'cost', cost: 10, margin: 33 },
    results: { cost: 10, price: 14.93, profit: 4.93, margin: 33, markup: '49.25%' },
  },
  {
    values: { know: 'price', price: 100, margin: 40 },
    results: { cost: 60, price: 100, profit: 40, margin: 40, markup: '66.67%' },
  },
  {
    values: { know: 'price', price: 49.99, margin: 22.5 },
    results: { cost: 38.74, price: 49.99, profit: 11.25, margin: 22.5, markup: '29.03%' },
  },
]

export const invalid = [
  { values: { know: 'both', cost: 5, price: 0 } },
  { values: { know: 'cost', cost: 60, margin: 100 } },
  { values: { know: 'price', price: 60, margin: 150 } },
  { values: { know: 'cost', cost: 1e308, margin: 99 } },
  { values: { know: 'price', price: 1e308, margin: -1e10 } },
]
