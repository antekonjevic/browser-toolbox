import { describe, expect, it } from 'vitest'
import { ToolError } from '#toolkit/tool-error.js'
import {
  MONEY,
  addTax,
  depositFor,
  futureValue,
  loanPayment,
  monthsText,
  periodsFor,
  removeTax,
  roundUpTo,
  toCents,
  wholeCount,
} from './money.js'

describe('toCents', () => {
  it.each([
    [1.005, 1.01],
    [1.004, 1],
    [2.675, 2.68],
    [0.125, 0.13],
    [-1.005, -1.01],
    [-0.004, -0],
    [1234.5, 1234.5],
    [0.1 + 0.2, 0.3],
  ])('%d is %d', (amount, expected) => {
    expect(toCents(amount)).toBe(expected)
  })

  it('goes with an output that always shows two decimals', () => {
    expect(MONEY).toEqual({ decimals: 2, fixed: true })
  })
})

describe('roundUpTo', () => {
  it.each([
    [33.333333, 0.01, 33.34],
    [33.33, 0.01, 33.33],
    [33.31, 0.1, 33.4],
    [33.3, 0.1, 33.3],
    [33.31, 0.5, 33.5],
    [33.5, 0.5, 33.5],
    [33.01, 1, 34],
    [33, 1, 33],
    [0.3, 0.1, 0.3],
  ])('%d to a multiple of %d is %d', (amount, step, expected) => {
    expect(roundUpTo(amount, step)).toBe(expected)
  })
})

describe('tax', () => {
  it('adds tax to a price', () => {
    expect(addTax(100, 20)).toEqual({ tax: 20, total: 120 })
    expect(addTax(19.99, 8.25)).toEqual({ tax: 1.65, total: 21.64 })
    expect(addTax(50, 0)).toEqual({ tax: 0, total: 50 })
  })

  it('takes tax out of a total', () => {
    expect(removeTax(120, 20)).toEqual({ price: 100, tax: 20 })
    expect(removeTax(21.64, 8.25)).toEqual({ price: 19.99, tax: 1.65 })
    expect(removeTax(99.99, 19)).toEqual({ price: 84.03, tax: 15.96 })
  })

  it('has parts that add up to the total', () => {
    for (let cents = 1; cents < 3000; cents += 7) {
      const total = cents / 100
      const { price, tax } = removeTax(total, 21)
      expect(toCents(price + tax)).toBe(total)
    }
  })
})

describe('loanPayment', () => {
  it('repays a loan in equal payments', () => {
    // 20,000 over 60 months at 6% a year.
    expect(loanPayment(20000, 0.005, 60)).toBeCloseTo(386.656, 3)
    // 200,000 over 30 years at 6.5% a year.
    expect(loanPayment(200000, 0.065 / 12, 360)).toBeCloseTo(1264.136, 3)
  })

  it('divides the amount when there is no interest', () => {
    expect(loanPayment(1200, 0, 12)).toBe(100)
  })

  it('leaves nothing owed after the last payment', () => {
    const payment = loanPayment(5000, 0.01, 24)
    let owed = 5000
    for (let i = 0; i < 24; i += 1) owed = owed * 1.01 - payment
    expect(owed).toBeCloseTo(0, 6)
  })
})

describe('futureValue', () => {
  it('grows a sum with compound interest', () => {
    expect(futureValue(10000, 0, 0.05, 10)).toBeCloseTo(16288.946, 3)
    expect(futureValue(1000, 0, 0.01, 12)).toBeCloseTo(1126.825, 3)
  })

  it('adds the deposits and what they earn', () => {
    // 100 at the end of each of 12 months at 1% a month.
    expect(futureValue(0, 100, 0.01, 12)).toBeCloseTo(1268.25, 2)
    expect(futureValue(500, 100, 0, 12)).toBe(1700)
  })
})

describe('wholeCount', () => {
  it('passes whole numbers from 1', () => {
    expect(wholeCount(1, 'The number of people')).toBe(1)
    expect(wholeCount(12, 'The number of people')).toBe(12)
  })

  it.each([0, -2, 2.5])('refuses %d', (value) => {
    expect(() => wholeCount(value, 'The number of people')).toThrow(ToolError)
    expect(() => wholeCount(value, 'The number of people')).toThrow(
      'The number of people must be a whole number, 1 or more.',
    )
  })
})

describe('depositFor', () => {
  it('is the deposit that futureValue turns into the goal', () => {
    const deposit = depositFor(10000, 1000, 0.0025, 60)
    expect(futureValue(1000, deposit, 0.0025, 60)).toBeCloseTo(10000, 8)
    expect(deposit).toBeCloseTo(136.7183, 3)
  })

  it('divides what is missing when there is no interest', () => {
    expect(depositFor(1200, 0, 0, 12)).toBe(100)
    expect(depositFor(1200, 600, 0, 12)).toBe(50)
  })

  it('is below zero when the start gets there alone', () => {
    expect(depositFor(1000, 990, 0.01, 12)).toBeLessThan(0)
    expect(depositFor(1000, 2000, 0, 12)).toBeLessThan(0)
  })
})

describe('periodsFor', () => {
  it('is the time futureValue needs', () => {
    const periods = periodsFor(10000, 1000, 150, 0.0025)
    expect(futureValue(1000, 150, 0.0025, periods)).toBeCloseTo(10000, 8)
    expect(Math.ceil(periods)).toBe(56)
  })

  it('counts deposits when there is no interest', () => {
    expect(periodsFor(1200, 200, 100, 0)).toBe(10)
  })

  it('works with interest alone', () => {
    expect(periodsFor(2000, 1000, 0, 0.01)).toBeCloseTo(Math.log(2) / Math.log(1.01), 10)
  })

  it('is 0 when the goal is reached already', () => {
    expect(periodsFor(1000, 1000, 50, 0.01)).toBe(0)
    expect(periodsFor(1000, 1500, 0, 0)).toBe(0)
  })

  it('is never when nothing is added', () => {
    expect(periodsFor(1000, 500, 0, 0)).toBe(Infinity)
    expect(periodsFor(1000, 0, 0, 0.01)).toBe(Infinity)
  })
})

describe('monthsText', () => {
  it.each([
    [0, '0 months'],
    [1, '1 month'],
    [11, '11 months'],
    [12, '1 year'],
    [13, '1 year and 1 month'],
    [24, '2 years'],
    [55, '4 years and 7 months'],
  ])('%d months is %s', (months, text) => {
    expect(monthsText(months)).toBe(text)
  })
})
