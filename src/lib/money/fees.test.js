import { describe, expect, it } from 'vitest'
import { ToolError } from '#toolkit/tool-error.js'
import {
  PAYPAL,
  STRIPE,
  afterFee,
  amountFor,
  feeChoices,
  feeOn,
  feeText,
  withExtra,
} from './fees.js'

const card = { percent: 2.9, fixed: 0.3 }
const ach = { percent: 0.8, most: 5 }
const bacs = { percent: 1, least: 0.2, most: 4 }
const sepa = { percent: 0, fixed: 0.35 }

describe('feeOn', () => {
  it.each([
    [100, card, 3.2],
    [10, card, 0.59],
    [49.99, card, 1.75],
    [0, card, 0],
    [0.2, card, 0.2],
    [100, ach, 0.8],
    [625, ach, 5],
    [10000, ach, 5],
    [5, bacs, 0.2],
    [150, bacs, 1.5],
    [900, bacs, 4],
    [20, sepa, 0.35],
    [100, { percent: 3.49, fixed: 0.49 }, 3.98],
    // 2.5% of 4.20 is half a cent over 10 cents.
    [4.2, { percent: 2.5 }, 0.11],
  ])('on %d with %o is %d', (amount, fee, expected) => {
    expect(feeOn(amount, fee)).toBe(expected)
  })

  it('leaves the rest', () => {
    expect(afterFee(100, card)).toBe(96.8)
    expect(afterFee(0.2, card)).toBe(0)
  })
})

describe('amountFor', () => {
  it.each([
    [100, card, 103.3],
    [96.8, card, 100],
    [0, card, 0],
    [100, ach, 100.81],
    [5000, ach, 5005],
    [5, bacs, 5.2],
    [150, bacs, 151.52],
    [900, bacs, 904],
    [20, sepa, 20.35],
    [0.01, { percent: 3.49, fixed: 0.49 }, 0.52],
  ])('to keep %d with %o ask for %d', (wanted, fee, expected) => {
    expect(amountFor(wanted, fee)).toBe(expected)
  })

  it('is the smallest amount that leaves enough, whatever the rounding', () => {
    const fees = [card, ach, bacs, sepa, { percent: 3.49, fixed: 0.49 }, { percent: 33.3 }]
    for (const fee of fees) {
      for (let cents = 1; cents <= 60000; cents += 37) {
        const wanted = cents / 100
        const amount = amountFor(wanted, fee)
        expect(afterFee(amount, fee)).toBeGreaterThanOrEqual(wanted)
        expect(afterFee(Math.round(amount * 100 - 1) / 100, fee)).toBeLessThan(wanted)
      }
    }
  })

  it('refuses a fee that takes everything', () => {
    expect(() => amountFor(10, { percent: 100 })).toThrow(ToolError)
    expect(() => amountFor(0, { percent: 120 })).toThrow('leaves nothing')
  })
})

describe('withExtra', () => {
  it('adds percent and keeps the rest', () => {
    expect(withExtra(card, 1.5)).toEqual({ percent: 4.4, fixed: 0.3 })
    expect(feeOn(100, withExtra({ percent: 3.49, fixed: 0.49 }, 1.5))).toBe(5.48)
  })
})

describe('feeText', () => {
  it.each([
    [card, '2.9% + 0.30'],
    [ach, '0.8%, at most 5.00'],
    [bacs, '1%, at least 0.20, at most 4.00'],
    [sepa, '0.35'],
    [{ percent: 2.99 }, '2.99%'],
    [withExtra({ percent: 3.15, fixed: 0.2 }, 2), '5.15% + 0.20'],
  ])('%o is %s', (fee, text) => {
    expect(feeText(fee)).toBe(text)
  })
})

describe('the tables', () => {
  const tables = [PAYPAL.fees, ...STRIPE.countries.map((country) => country.fees)]

  it('say when they were checked', () => {
    expect(PAYPAL.checked).toMatch(/^[A-Z][a-z]+ 20\d\d$/)
    expect(STRIPE.checked).toMatch(/^[A-Z][a-z]+ 20\d\d$/)
    expect(PAYPAL.published).toMatch(/^[A-Z][a-z]+ \d+, 20\d\d$/)
  })

  it.each(tables)('have a name and a sensible fee in every row, and no id twice', (...fees) => {
    expect(new Set(fees.map((fee) => fee.id)).size).toBe(fees.length)
    for (const fee of fees) {
      expect(fee.name).toMatch(/^[A-Z]/)
      expect(fee.percent).toBeGreaterThanOrEqual(0)
      expect(fee.percent).toBeLessThan(10)
      expect(fee.fixed ?? 0).toBeLessThan(1)
      expect(feeOn(100, fee)).toBeGreaterThan(0)
    }
  })

  it('know what another country or currency adds', () => {
    expect(PAYPAL.abroad).toBe(1.5)
    expect(STRIPE.countries.map((country) => [country.id, country.conversion])).toEqual([
      ['us', 1],
      ['uk', 2],
      ['euro', 2],
    ])
    for (const country of STRIPE.countries) {
      expect(country.fees.filter((fee) => fee.cards === false)).toHaveLength(1)
    }
  })

  it('become the choices of a select', () => {
    expect(feeChoices(PAYPAL.fees)[0]).toEqual({
      value: 'checkout',
      label: 'PayPal Checkout, guest checkout or Venmo (3.49% + 0.49)',
    })
    expect(feeChoices(STRIPE.countries[1].fees).at(-1)).toEqual({
      value: 'debit',
      label: 'Bacs Direct Debit (1%, at least 0.20, at most 4.00)',
    })
  })
})
