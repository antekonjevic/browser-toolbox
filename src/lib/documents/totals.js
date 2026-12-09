// Money sums for a business document: line amounts, discount, tax and total.

/** How many decimals a currency has: 2 for dollars and euros, 0 for yen. */
export function currencyDigits(currency) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).resolvedOptions()
    .maximumFractionDigits
}

/**
 * Rounds an amount to the decimals of its currency, halves away from zero.
 * The small nudge is for amounts such as 1.005, which a computer stores as a
 * little less and would round down.
 */
export function roundMoney(amount, digits) {
  const factor = 10 ** digits
  const rounded = Math.round(Math.abs(amount) * factor * (1 + Number.EPSILON)) / factor
  return amount < 0 ? -rounded : rounded
}

/**
 * The sums of a document. Each line is rounded on its own, as it is printed;
 * the discount is taken off the subtotal, and tax is charged on what is left.
 */
export function documentTotals({ items, discountPercent = 0, taxPercent = 0, digits = 2 }) {
  const lines = items.map((item) => ({
    ...item,
    amount: roundMoney(item.quantity * item.price, digits),
  }))
  const subtotal = roundMoney(
    lines.reduce((sum, line) => sum + line.amount, 0),
    digits,
  )
  const discount = roundMoney((subtotal * discountPercent) / 100, digits)
  const tax = roundMoney(((subtotal - discount) * taxPercent) / 100, digits)
  return { lines, subtotal, discount, tax, total: roundMoney(subtotal - discount + tax, digits) }
}

/**
 * An amount with its currency, such as $1,234.50. With `precise`, a unit
 * price keeps decimals past the cent, such as $0.0125.
 */
export function formatMoney(amount, currency, { precise = false } = {}) {
  const options = { style: 'currency', currency }
  if (precise) options.maximumFractionDigits = 6
  // Zero is never shown as "-$0.00".
  return new Intl.NumberFormat('en-US', options).format(amount || 0)
}
