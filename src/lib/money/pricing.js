// Cost, price, margin and markup. Margin is the profit as a share of the
// price; markup is the same profit as a share of the cost.
import { ToolError } from '#toolkit/tool-error.js'
import { toCents } from './money.js'

/** The markup that gives a margin, both in percent: 20 of margin is 25 of markup. */
export function marginToMarkup(margin) {
  if (margin >= 100) {
    throw new ToolError('A margin must be below 100%: at 100% the cost would be nothing.')
  }
  return (margin / (100 - margin)) * 100
}

/** The margin a markup gives, both in percent: 25 of markup is 20 of margin. */
export function markupToMargin(markup) {
  if (markup <= -100) {
    throw new ToolError('A markup must be above -100%: at -100% the price would be nothing.')
  }
  return (markup / (100 + markup)) * 100
}

/**
 * Everything from a cost and a price. The margin is null when the price is 0
 * and the markup is null when the cost is 0: there is nothing to divide by.
 */
export function fromCostAndPrice(cost, price) {
  const profit = toCents(price - cost)
  return {
    cost,
    price,
    profit,
    margin: price === 0 ? null : ((price - cost) / price) * 100,
    markup: cost === 0 ? null : ((price - cost) / cost) * 100,
  }
}

/** The price, to the cent, that leaves `margin` percent of itself as profit. */
export function fromCostAndMargin(cost, margin) {
  const markup = marginToMarkup(margin)
  const price = toCents(cost * (1 + markup / 100))
  return { cost, price, profit: toCents(price - cost), margin, markup }
}

/** The price, to the cent, that is the cost and `markup` percent of it. */
export function fromCostAndMarkup(cost, markup) {
  const margin = markupToMargin(markup)
  const price = toCents(cost * (1 + markup / 100))
  return { cost, price, profit: toCents(price - cost), margin, markup }
}

/** The cost, to the cent, that a price with `margin` percent of profit leaves. */
export function fromPriceAndMargin(price, margin) {
  const markup = marginToMarkup(margin)
  const cost = toCents(price * (1 - margin / 100))
  return { cost, price, profit: toCents(price - cost), margin, markup }
}

/** The cost, to the cent, that was marked up by `markup` percent to the price. */
export function fromPriceAndMarkup(price, markup) {
  const margin = markupToMargin(markup)
  const cost = toCents(price / (1 + markup / 100))
  return { cost, price, profit: toCents(price - cost), margin, markup }
}
