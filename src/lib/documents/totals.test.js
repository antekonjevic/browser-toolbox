import { describe, expect, it } from 'vitest'
import { currencyDigits, documentTotals, formatMoney, roundMoney } from './totals.js'

describe('currencyDigits', () => {
  it('knows the decimals of a currency', () => {
    expect(currencyDigits('USD')).toBe(2)
    expect(currencyDigits('EUR')).toBe(2)
    expect(currencyDigits('JPY')).toBe(0)
    expect(currencyDigits('KWD')).toBe(3)
  })
})

describe('roundMoney', () => {
  it.each([
    [1.005, 2, 1.01],
    [1.004, 2, 1],
    [2.675, 2, 2.68],
    [0.1 + 0.2, 2, 0.3],
    [1.115, 2, 1.12],
    [8.345, 2, 8.35],
    [1234.5, 0, 1235],
    [0.0005, 3, 0.001],
    [-1.005, 2, -1.01],
    [-0.004, 2, -0],
    [0, 2, 0],
    [19.99, 2, 19.99],
  ])('rounds %d to %d decimals as %d', (amount, digits, rounded) => {
    expect(roundMoney(amount, digits)).toBe(rounded)
  })
})

describe('documentTotals', () => {
  const items = [
    { description: 'Design', quantity: 3, price: 19.99 },
    { description: 'Hosting', quantity: 1.5, price: 0.333 },
  ]

  it('adds up lines that are rounded one by one', () => {
    const totals = documentTotals({ items })
    expect(totals.lines.map((line) => line.amount)).toEqual([59.97, 0.5])
    expect(totals.lines[0].description).toBe('Design')
    expect(totals).toMatchObject({ subtotal: 60.47, discount: 0, tax: 0, total: 60.47 })
  })

  it('takes the discount off first and charges tax on the rest', () => {
    const totals = documentTotals({ items, discountPercent: 10, taxPercent: 25 })
    // 10% of 60.47 is 6.047; 25% of 54.42 is 13.605.
    expect(totals).toMatchObject({ subtotal: 60.47, discount: 6.05, tax: 13.61, total: 68.03 })
  })

  it('works in whole units for a currency without decimals', () => {
    const totals = documentTotals({
      items: [{ description: 'Tea', quantity: 3, price: 333.5 }],
      taxPercent: 10,
      digits: 0,
    })
    expect(totals).toMatchObject({ subtotal: 1001, tax: 100, total: 1101 })
  })

  it('gives zero for a document without lines, and keeps a credit negative', () => {
    expect(documentTotals({ items: [] })).toEqual({
      lines: [],
      subtotal: 0,
      discount: 0,
      tax: 0,
      total: 0,
    })
    const credit = documentTotals({
      items: [{ description: 'Refund', quantity: 1, price: -50 }],
      taxPercent: 20,
    })
    expect(credit).toMatchObject({ subtotal: -50, tax: -10, total: -60 })
  })
})

describe('formatMoney', () => {
  it('writes an amount the way its currency is written', () => {
    expect(formatMoney(1234.5, 'USD')).toBe('$1,234.50')
    expect(formatMoney(1234.5, 'EUR')).toBe('€1,234.50')
    expect(formatMoney(1234.5, 'JPY')).toBe('¥1,235')
    expect(formatMoney(-8, 'GBP')).toBe('-£8.00')
    expect(formatMoney(-0, 'USD')).toBe('$0.00')
  })

  it('keeps the decimals of a unit price', () => {
    expect(formatMoney(0.0125, 'USD', { precise: true })).toBe('$0.0125')
    expect(formatMoney(40, 'USD', { precise: true })).toBe('$40.00')
    expect(formatMoney(0.0125, 'USD')).toBe('$0.01')
  })
})
