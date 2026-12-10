import { describe, expect, it } from 'vitest'
import { ToolError } from '#toolkit/tool-error.js'
import {
  PERCENTILE_METHODS,
  ascending,
  geometricMean,
  harmonicMean,
  mean,
  median,
  modes,
  percentile,
  squares,
  standing,
  total,
  variance,
} from './statistics.js'

describe('total and mean', () => {
  it('adds without losing the small parts', () => {
    expect(total([0.1, 0.2, 0.3])).toBe(0.6)
    expect(total([1e16, 1, -1e16])).toBe(1)
    expect(total([1, 1e16, -1e16])).toBe(1)
    expect(total([])).toBe(0)
    expect(total([-2, 2])).toBe(0)
  })

  it('averages', () => {
    expect(mean([4, 8, 15, 16, 23, 42])).toBe(18)
    expect(mean([0.1, 0.2, 0.3])).toBeCloseTo(0.2, 15)
  })
})

describe('median', () => {
  it('is the middle of a sorted list', () => {
    expect(median(ascending([5, 1, 3]))).toBe(3)
    expect(median(ascending([4, 1, 3, 2]))).toBe(2.5)
    expect(median([7])).toBe(7)
    expect(ascending([10, 9, 100, -1])).toEqual([-1, 9, 10, 100])
  })
})

describe('modes', () => {
  it('finds what appears most often', () => {
    expect(modes([1, 2, 2, 3])).toEqual({ values: [2], times: 2 })
    expect(modes([3, 1, 3, 1, 2])).toEqual({ values: [1, 3], times: 2 })
    expect(modes([1, 2, 3])).toEqual({ values: [], times: 1 })
    expect(modes([5, 5, 5])).toEqual({ values: [5], times: 3 })
  })
})

describe('variance', () => {
  const values = [2, 4, 4, 4, 5, 5, 7, 9]

  it('divides by n for a population and by n - 1 for a sample', () => {
    expect(squares(values)).toBe(32)
    expect(variance(values, false)).toBe(4)
    expect(variance(values, true)).toBeCloseTo(32 / 7, 12)
    expect(variance([5], false)).toBe(0)
  })
})

describe('other means', () => {
  it('works out the geometric and the harmonic mean', () => {
    expect(geometricMean([2, 8])).toBeCloseTo(4, 12)
    expect(geometricMean([1, 10, 100])).toBeCloseTo(10, 12)
    expect(harmonicMean([40, 60])).toBeCloseTo(48, 12)
    expect(harmonicMean([1, 2, 4])).toBeCloseTo(12 / 7, 12)
  })
})

describe('percentile', () => {
  const sorted = [15, 20, 35, 40, 50]

  it.each([
    [0, 15],
    [25, 20],
    [40, 29],
    [50, 35],
    [90, 46],
    [100, 50],
  ])('inclusive: the %dth is %d', (percent, value) => {
    expect(percentile(sorted, percent)).toBeCloseTo(value, 12)
  })

  it.each([
    [25, 17.5],
    [40, 26],
    [50, 35],
    [75, 45],
    [20, 16],
  ])('exclusive: the %dth is %d', (percent, value) => {
    expect(percentile(sorted, percent, 'exclusive')).toBeCloseTo(value, 12)
  })

  it('exclusive has no answer near the ends', () => {
    expect(percentile(sorted, 10, 'exclusive')).toBeNull()
    expect(percentile(sorted, 90, 'exclusive')).toBeNull()
    expect(percentile(sorted, 100, 'exclusive')).toBeNull()
    expect(percentile(sorted, 0, 'exclusive')).toBeNull()
    expect(percentile([1, 2], 25, 'exclusive')).toBeNull()
    expect(percentile([1, 2, 3], 25, 'exclusive')).toBe(1)
    expect(percentile([1, 2, 3], 75, 'exclusive')).toBe(3)
  })

  it.each([
    [0, 15],
    [5, 15],
    [20, 15],
    [21, 20],
    [40, 20],
    [50, 35],
    [100, 50],
  ])('nearest rank: the %dth is %d', (percent, value) => {
    expect(percentile(sorted, percent, 'nearest')).toBe(value)
  })

  it('lands on a number when the place is whole', () => {
    expect(percentile([1, 2, 3, 4, 5, 6, 7, 8, 9], 25)).toBe(3)
    expect(percentile([10], 50)).toBe(10)
    expect(percentile([10], 50, 'exclusive')).toBe(10)
    expect(percentile([10], 37, 'nearest')).toBe(10)
  })

  it('refuses a percentile out of range', () => {
    expect(() => percentile(sorted, -1)).toThrow(ToolError)
    expect(() => percentile(sorted, 101)).toThrow('A percentile is from 0 to 100.')
    expect(() => percentile(sorted, NaN)).toThrow(ToolError)
  })

  it('names its methods', () => {
    expect(PERCENTILE_METHODS.map((method) => method.value)).toEqual([
      'inclusive',
      'exclusive',
      'nearest',
    ])
  })
})

describe('standing', () => {
  it('counts what is below and what is equal', () => {
    expect(standing([1, 2, 2, 3, 4], 2)).toEqual({ below: 1, equal: 2 })
    expect(standing([1, 2, 3], 10)).toEqual({ below: 3, equal: 0 })
    expect(standing([1, 2, 3], 0)).toEqual({ below: 0, equal: 0 })
  })
})
