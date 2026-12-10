// Sums of money: rounding to cents, tax, loans and interest. Amounts carry no
// currency: the arithmetic is the same in all of them.
import { ToolError } from '#toolkit/tool-error.js'

/** How an output shows an amount of money: always two decimals. */
export const MONEY = { decimals: 2, fixed: true }

/**
 * To the nearest cent, half a cent going away from zero. 1.005 is stored as a
 * hair less than that, so the comparison allows for it.
 */
export function toCents(amount) {
  const cents = Math.round(Math.abs(amount) * 100 + 1e-7) / 100
  return amount < 0 ? -cents : cents
}

/** Up to the next multiple of `step` (0.01, 0.5, 1), unless it is one already. */
export function roundUpTo(amount, step) {
  return toCents(Math.ceil(amount / step - 1e-7) * step)
}

/** The tax on a price, and the price with it. */
export function addTax(price, rate) {
  const tax = toCents((price * rate) / 100)
  return { tax, total: toCents(price + tax) }
}

/** The price a total had before tax was added, and that tax. */
export function removeTax(total, rate) {
  const price = toCents(total / (1 + rate / 100))
  return { price, tax: toCents(total - price) }
}

/**
 * The payment that repays `amount` in `count` equal payments, with `rate` (a
 * fraction, 0.005 for half a percent) charged on what is still owed each
 * period.
 */
export function loanPayment(amount, rate, count) {
  if (rate === 0) return amount / count
  return (amount * rate) / (1 - (1 + rate) ** -count)
}

/**
 * What a sum grows to: `start` now and `deposit` at the end of every period,
 * for `periods` periods at `rate` (a fraction) a period.
 */
export function futureValue(start, deposit, rate, periods) {
  if (rate === 0) return start + deposit * periods
  const growth = (1 + rate) ** periods
  return start * growth + (deposit * (growth - 1)) / rate
}

/**
 * The deposit at the end of every period that turns `start` into `goal` in
 * `periods` periods at `rate` (a fraction) a period. It is 0 or less when
 * `start` gets there alone.
 */
export function depositFor(goal, start, rate, periods) {
  if (rate === 0) return (goal - start) / periods
  const growth = (1 + rate) ** periods
  return ((goal - start * growth) * rate) / (growth - 1)
}

/**
 * How many periods it takes `start`, with `deposit` added at the end of every
 * period, to reach `goal`: seldom a whole number, and Infinity when it never
 * gets there.
 */
export function periodsFor(goal, start, deposit, rate) {
  if (start >= goal) return 0
  if (rate === 0) return deposit > 0 ? (goal - start) / deposit : Infinity
  const base = start * rate + deposit
  if (base === 0) return Infinity
  return Math.log((goal * rate + deposit) / base) / Math.log(1 + rate)
}

/** "3 years and 4 months", from a whole number of months. */
export function monthsText(months) {
  const count = (number, unit) => `${number} ${unit}${number === 1 ? '' : 's'}`
  const years = Math.floor(months / 12)
  const rest = months % 12
  if (years === 0) return count(rest, 'month')
  return rest === 0 ? count(years, 'year') : `${count(years, 'year')} and ${count(rest, 'month')}`
}

/** A count of people or payments: a whole number, one or more. */
export function wholeCount(value, name) {
  if (!Number.isInteger(value) || value < 1) {
    throw new ToolError(`${name} must be a whole number, 1 or more.`)
  }
  return value
}
