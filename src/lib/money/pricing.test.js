import { describe, expect, it } from 'vitest'
import { ToolError } from '#toolkit/tool-error.js'
import {
  fromCostAndMargin,
  fromCostAndMarkup,
  fromCostAndPrice,
  fromPriceAndMargin,
  fromPriceAndMarkup,
  marginToMarkup,
  markupToMargin,
} from './pricing.js'

describe('margin and markup', () => {
  it.each([
    [20, 25],
    [50, 100],
    [0, 0],
    [-25, -20],
    [75, 300],
  ])('a margin of %d%% is a markup of %d%%', (margin, markup) => {
    expect(marginToMarkup(margin)).toBeCloseTo(markup, 10)
    expect(markupToMargin(markup)).toBeCloseTo(margin, 10)
  })

  it('has no markup for a margin of 100% or more', () => {
    expect(() => marginToMarkup(100)).toThrow(ToolError)
    expect(() => marginToMarkup(120)).toThrow('below 100%')
  })

  it('has no margin for a markup of -100% or less', () => {
    expect(() => markupToMargin(-100)).toThrow(ToolError)
    expect(() => markupToMargin(-150)).toThrow('above -100%')
  })
})

describe('fromCostAndPrice', () => {
  it('gives profit, margin and markup', () => {
    expect(fromCostAndPrice(60, 100)).toEqual({
      cost: 60,
      price: 100,
      profit: 40,
      margin: 40,
      markup: (40 / 60) * 100,
    })
  })

  it('goes below zero for a sale at a loss', () => {
    const { profit, margin, markup } = fromCostAndPrice(10, 8)
    expect(profit).toBe(-2)
    expect(margin).toBeCloseTo(-25, 10)
    expect(markup).toBeCloseTo(-20, 10)
  })

  it('has no margin without a price and no markup without a cost', () => {
    expect(fromCostAndPrice(5, 0).margin).toBeNull()
    expect(fromCostAndPrice(5, 0).markup).toBe(-100)
    expect(fromCostAndPrice(0, 5).markup).toBeNull()
    expect(fromCostAndPrice(0, 5).margin).toBe(100)
  })

  it('rounds the profit to the cent', () => {
    expect(fromCostAndPrice(0.1, 0.3).profit).toBe(0.2)
  })
})

describe('a price from a cost', () => {
  it('leaves the margin asked for', () => {
    expect(fromCostAndMargin(60, 40)).toEqual({
      cost: 60,
      price: 100,
      profit: 40,
      margin: 40,
      markup: expect.closeTo(66.6666666667, 8),
    })
    expect(fromCostAndMargin(10, 33).price).toBe(14.93)
  })

  it('adds the markup asked for', () => {
    expect(fromCostAndMarkup(60, 50)).toEqual({
      cost: 60,
      price: 90,
      profit: 30,
      margin: expect.closeTo(33.3333333333, 8),
      markup: 50,
    })
    expect(fromCostAndMarkup(19.99, 35).price).toBe(26.99)
  })

  it('refuses a margin of 100% and a markup of -100%', () => {
    expect(() => fromCostAndMargin(10, 100)).toThrow(ToolError)
    expect(() => fromCostAndMarkup(10, -100)).toThrow(ToolError)
  })
})

describe('a cost from a price', () => {
  it('takes the margin out', () => {
    expect(fromPriceAndMargin(100, 40)).toEqual({
      cost: 60,
      price: 100,
      profit: 40,
      margin: 40,
      markup: expect.closeTo(66.6666666667, 8),
    })
  })

  it('takes the markup out', () => {
    expect(fromPriceAndMarkup(90, 50)).toEqual({
      cost: 60,
      price: 90,
      profit: 30,
      margin: expect.closeTo(33.3333333333, 8),
      markup: 50,
    })
    expect(fromPriceAndMarkup(26.99, 35).cost).toBe(19.99)
  })

  it('refuses a margin of 100% and a markup of -100%', () => {
    expect(() => fromPriceAndMargin(10, 100)).toThrow(ToolError)
    expect(() => fromPriceAndMarkup(10, -100)).toThrow(ToolError)
  })
})
