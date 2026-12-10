// What payment services keep of a payment. The services change these rates
// from time to time: when one does, update its table and its date.
import { ToolError } from '#toolkit/tool-error.js'
import { toCents } from './money.js'

/**
 * A fee is { percent, fixed?, least?, most? }: a share of the amount, a fixed
 * sum on top, and for bank debits the least and the most the fee can be.
 * It is rounded to the cent, half a cent up, and is never more than the amount.
 */
export function feeOn(amount, { percent, fixed = 0, least = 0, most = Infinity }) {
  return Math.min(Math.max(toCents((amount * percent) / 100 + fixed), least), most, amount)
}

/** What is left of the amount after the fee. */
export const afterFee = (amount, fee) => toCents(amount - feeOn(amount, fee))

/**
 * The smallest amount to ask for so that `wanted` is left after the fee. The
 * formula gives it to within a cent; the steps around it settle the rounding.
 */
export function amountFor(wanted, fee) {
  const { percent, fixed = 0, least = 0, most = Infinity } = fee
  if (percent >= 100) throw new ToolError('A fee of 100% or more leaves nothing of any amount.')
  if (wanted === 0) return 0
  const byRate = (wanted + fixed) / (1 - percent / 100)
  const taken = Math.min(Math.max(byRate - wanted, least), most)
  let amount = toCents(wanted + taken - 0.02)
  while (afterFee(amount, fee) < wanted) amount = toCents(amount + 0.01)
  return amount
}

/** The same fee with more percent on top (another country, another currency). */
export const withExtra = (fee, extra) => ({ ...fee, percent: fee.percent + extra })

/** "2.9% + 0.30", "0.8%, at most 5.00", "0.35": a fee in a few characters. */
export function feeText({ percent, fixed = 0, least = 0, most = Infinity }) {
  const sum = (amount) => amount.toFixed(2)
  const parts = []
  if (percent > 0) parts.push(`${Number(percent.toFixed(2))}%`)
  if (fixed > 0) parts.push(sum(fixed))
  const limits = []
  if (least > 0) limits.push(`at least ${sum(least)}`)
  if (most < Infinity) limits.push(`at most ${sum(most)}`)
  return [parts.join(' + '), ...limits].join(', ')
}

/**
 * PayPal, for accounts in the United States, with the fixed fee of payments
 * received in US dollars. From PayPal's merchant fees page.
 */
export const PAYPAL = {
  published: 'November 23, 2026',
  checked: 'December 2026',
  // On top of any of these when the payer is in another country.
  abroad: 1.5,
  fees: [
    {
      id: 'checkout',
      name: 'PayPal Checkout, guest checkout or Venmo',
      percent: 3.49,
      fixed: 0.49,
    },
    { id: 'card', name: 'Standard card payment', percent: 2.99, fixed: 0.49 },
    { id: 'advanced', name: 'Advanced card payment', percent: 2.89, fixed: 0.29 },
    { id: 'later', name: 'Pay Later', percent: 4.99, fixed: 0.49 },
    { id: 'goods', name: 'Money sent for goods and services', percent: 2.99 },
    { id: 'present', name: 'Point of sale: card present or QR code', percent: 2.29, fixed: 0.09 },
    { id: 'keyed', name: 'Point of sale: card typed in', percent: 3.49, fixed: 0.09 },
    { id: 'donation', name: 'Donation', percent: 2.89, fixed: 0.49 },
    { id: 'charity', name: 'Confirmed charity', percent: 1.99, fixed: 0.49 },
  ],
}

/**
 * Stripe's standard prices by the country of the account, in that country's
 * currency. `conversion` is added when the payment is in another currency
 * than the account pays out in; `cards: false` marks a bank debit, which is
 * never converted here. From Stripe's pricing pages (the euro prices as shown
 * for Ireland and Croatia).
 */
export const STRIPE = {
  checked: 'December 2026',
  countries: [
    {
      id: 'us',
      name: 'United States',
      conversion: 1,
      fees: [
        { id: 'card', name: 'Card online', percent: 2.9, fixed: 0.3 },
        { id: 'abroad', name: 'Card from another country, online', percent: 4.4, fixed: 0.3 },
        { id: 'keyed', name: 'Card typed in by hand', percent: 3.4, fixed: 0.3 },
        { id: 'present', name: 'Card in person', percent: 2.7, fixed: 0.05 },
        {
          id: 'present-abroad',
          name: 'Card from another country, in person',
          percent: 4.2,
          fixed: 0.05,
        },
        { id: 'debit', name: 'ACH Direct Debit', percent: 0.8, most: 5, cards: false },
      ],
    },
    {
      id: 'uk',
      name: 'United Kingdom',
      conversion: 2,
      fees: [
        { id: 'card', name: 'Standard UK card online', percent: 1.5, fixed: 0.2 },
        { id: 'premium', name: 'Premium UK card online', percent: 2.8, fixed: 0.2 },
        { id: 'near', name: 'EEA card online', percent: 2.5, fixed: 0.2 },
        { id: 'abroad', name: 'Card from any other country, online', percent: 3.15, fixed: 0.2 },
        { id: 'present', name: 'UK or EEA card in person', percent: 1.4, fixed: 0.1 },
        { id: 'present-abroad', name: 'Any other card in person', percent: 2.9, fixed: 0.1 },
        { id: 'debit', name: 'Bacs Direct Debit', percent: 1, least: 0.2, most: 4, cards: false },
      ],
    },
    {
      id: 'euro',
      name: 'Euro countries',
      conversion: 2,
      fees: [
        { id: 'card', name: 'Standard EEA card online', percent: 1.5, fixed: 0.25 },
        { id: 'premium', name: 'Premium EEA card online', percent: 2.8, fixed: 0.25 },
        { id: 'near', name: 'UK card online', percent: 2.5, fixed: 0.25 },
        { id: 'abroad', name: 'Card from any other country, online', percent: 3.15, fixed: 0.25 },
        { id: 'present', name: 'EEA or UK card in person', percent: 1.4, fixed: 0.1 },
        { id: 'present-abroad', name: 'Any other card in person', percent: 2.9, fixed: 0.1 },
        { id: 'debit', name: 'SEPA Direct Debit', percent: 0, fixed: 0.35, cards: false },
      ],
    },
  ],
}

/** The fees as the choices of a select: the name, then the fee in brackets. */
export const feeChoices = (fees) =>
  fees.map((fee) => ({ value: fee.id, label: `${fee.name} (${feeText(fee)})` }))
