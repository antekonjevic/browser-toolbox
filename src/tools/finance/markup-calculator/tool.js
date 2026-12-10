// The selling price a markup gives, or the markup between a cost and a price.
import { MONEY } from '#lib/money/money.js'
import { fromCostAndMarkup, fromCostAndPrice, fromPriceAndMarkup } from '#lib/money/pricing.js'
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
      { value: 'cost', label: 'Cost and markup' },
      { value: 'both', label: 'Cost and price' },
      { value: 'price', label: 'Price and markup' },
    ],
    default: 'cost',
  },
  { id: 'cost', type: 'number', label: 'Cost', default: 60, min: 0, show: known('cost', 'both') },
  {
    id: 'markup',
    type: 'number',
    label: 'Markup, added to the cost',
    default: 50,
    suffix: '%',
    show: known('cost', 'price'),
  },
  {
    id: 'price',
    type: 'number',
    label: 'Selling price',
    default: 90,
    min: 0,
    show: known('both', 'price'),
  },
]

export const outputs = [
  { id: 'price', label: 'Selling price', ...MONEY },
  { id: 'profit', label: 'Profit', ...MONEY },
  { id: 'markup', label: 'Markup (profit as a share of the cost)', decimals: 2, suffix: '%' },
  { id: 'cost', label: 'Cost', ...MONEY },
  { id: 'margin', label: 'Margin (profit as a share of the price)' },
]

const PERCENT = { decimals: 2, suffix: '%' }

export function calculate({ know, cost, price, markup }) {
  if (know === 'cost') return checked(fromCostAndMarkup(cost, markup))
  if (know === 'price') return checked(fromPriceAndMarkup(price, markup))
  if (cost === 0) throw new ToolError('The cost must be above 0 to have a markup.')
  const result = fromCostAndPrice(cost, price)
  return withMargin(result)
}

function checked(result) {
  finite(result.price)
  finite(result.cost)
  return withMargin(result)
}

/** The margin as text: of a price of nothing there is none to name. */
function withMargin(result) {
  const margin =
    result.margin === null ? 'None: the price is 0' : formatResult(PERCENT, finite(result.margin))
  return { ...result, margin }
}

export const examples = [
  {
    values: { know: 'cost', cost: 60, markup: 50 },
    results: { cost: 60, price: 90, profit: 30, margin: '33.33%', markup: 50 },
  },
  {
    values: { know: 'cost', cost: 19.99, markup: 35 },
    results: { cost: 19.99, price: 26.99, profit: 7, margin: '25.93%', markup: 35 },
  },
  {
    values: { know: 'cost', cost: 40, markup: -10 },
    results: { cost: 40, price: 36, profit: -4, margin: '-11.11%', markup: -10 },
  },
  {
    values: { know: 'both', cost: 60, price: 90 },
    results: { cost: 60, price: 90, profit: 30, margin: '33.33%', markup: 50 },
  },
  {
    values: { know: 'both', cost: 12.4, price: 19.99 },
    results: {
      cost: 12.4,
      price: 19.99,
      profit: 7.59,
      margin: '37.97%',
      markup: 61.209677419354826,
    },
  },
  {
    values: { know: 'both', cost: 5, price: 0 },
    results: { cost: 5, price: 0, profit: -5, margin: 'None: the price is 0', markup: -100 },
  },
  {
    values: { know: 'price', price: 90, markup: 50 },
    results: { cost: 60, price: 90, profit: 30, margin: '33.33%', markup: 50 },
  },
  {
    values: { know: 'price', price: 26.99, markup: 35 },
    results: { cost: 19.99, price: 26.99, profit: 7, margin: '25.93%', markup: 35 },
  },
]

export const invalid = [
  { values: { know: 'both', cost: 0, price: 5 } },
  { values: { know: 'cost', cost: 60, markup: -100 } },
  { values: { know: 'price', price: 60, markup: -120 } },
  { values: { know: 'cost', cost: 1e308, markup: 100 } },
  { values: { know: 'price', price: 1e308, markup: -99.999999 } },
]
