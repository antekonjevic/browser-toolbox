import { describe, expect, it } from 'vitest'
import { cryptoRandom, seededRandom } from '#lib/crypto/random.js'
import { ALGORITHM_FIELD, sortSteps, startValues, stateAt, stepText } from './tool.js'

const NAMES = ALGORITHM_FIELD.data.map((item) => item.value)
const sorted = (count) => Array.from({ length: count }, (_, i) => i + 1)
const finish = (algorithm, values) => {
  const steps = sortSteps(algorithm, values)
  return { steps, ...stateAt(values, steps, steps.length) }
}

describe('sorting algorithm visualizer', () => {
  it.each(NAMES)('%s sort puts any row in order', (algorithm) => {
    const random = cryptoRandom()
    for (const count of [5, 8, 30, 100]) {
      for (const order of ['random', 'random', 'nearly', 'reversed']) {
        const values = startValues(count, order, random)
        expect(finish(algorithm, values).row, `${count} ${order}`).toEqual(sorted(count))
        // The row it was given is left as it was.
        expect(values.toSorted((a, b) => a - b)).toEqual(sorted(count))
      }
    }
    // The shortest rows there are.
    for (const row of [[1], [1, 2], [2, 1], [3, 1, 2], [2, 3, 1]]) {
      expect(finish(algorithm, row).row).toEqual(sorted(row.length))
    }
    // Values that are equal are no trouble.
    expect(finish(algorithm, [3, 1, 3, 2, 1, 2, 3]).row).toEqual([1, 1, 2, 2, 3, 3, 3])
    expect(sortSteps(algorithm, [])).toEqual([])
  })

  it('takes the steps each algorithm is known for', () => {
    const counts = (algorithm, values) => {
      const { comparisons, writes } = finish(algorithm, values)
      return [comparisons, writes]
    }
    // In order already: bubble and insertion sort look once and stop.
    expect(counts('bubble', sorted(10))).toEqual([9, 0])
    expect(counts('insertion', sorted(10))).toEqual([9, 0])
    // Selection sort compares every pair whatever the order: 10 × 9 / 2.
    expect(counts('selection', sorted(10))).toEqual([45, 0])
    expect(counts('selection', sorted(10).reverse())).toEqual([45, 10])
    // Reversed: bubble and insertion sort swap every pair.
    expect(counts('bubble', sorted(10).reverse())).toEqual([45, 90])
    expect(counts('insertion', sorted(10).reverse())).toEqual([45, 90])
    // Merge sort writes every value once on each of its levels: 8 × 3.
    expect(counts('merge', sorted(8).reverse())).toEqual([12, 24])
    // Quick sort with the last value as pivot is slowest on a sorted row.
    expect(counts('quick', sorted(10))).toEqual([45, 0])
    // Heap sort: 3 to the top, then to the end; 2 to the top, then to its place.
    expect(counts('heap', [1, 2, 3])).toEqual([3, 8])
  })

  it('writes out the first steps of a bubble sort', () => {
    expect(sortSteps('bubble', [2, 1, 3])).toEqual([
      { kind: 'compare', i: 0, j: 1 },
      { kind: 'swap', i: 0, j: 1 },
      { kind: 'compare', i: 1, j: 2 },
      { kind: 'compare', i: 0, j: 1 },
    ])
    expect(sortSteps('merge', [2, 1])).toEqual([
      { kind: 'compare', i: 0, j: 1 },
      { kind: 'write', i: 0, value: 1 },
      { kind: 'write', i: 1, value: 2 },
    ])
  })

  it('shows the row at any step, with what the last step touched', () => {
    const values = [2, 1, 3]
    const steps = sortSteps('bubble', values)
    expect(stateAt(values, steps, 0)).toEqual({
      row: [2, 1, 3],
      comparisons: 0,
      writes: 0,
      kind: null,
      touched: [],
    })
    expect(stateAt(values, steps, 1)).toMatchObject({
      row: [2, 1, 3],
      kind: 'compare',
      touched: [0, 1],
    })
    expect(stateAt(values, steps, 2)).toEqual({
      row: [1, 2, 3],
      comparisons: 1,
      writes: 2,
      kind: 'swap',
      touched: [0, 1],
    })
    const merge = sortSteps('merge', [2, 1])
    expect(stateAt([2, 1], merge, 2)).toMatchObject({
      row: [1, 1],
      writes: 1,
      kind: 'write',
      touched: [0],
    })
  })

  it('says each step in words', () => {
    expect(stepText(undefined)).toBe('Nothing has happened yet.')
    expect(stepText({ kind: 'compare', i: 0, j: 1 })).toBe('Compared positions 1 and 2.')
    expect(stepText({ kind: 'swap', i: 4, j: 9 })).toBe('Swapped positions 5 and 10.')
    expect(stepText({ kind: 'write', i: 2, value: 7 })).toBe('Wrote 7 to position 3.')
  })

  it('starts from a row that is random, nearly sorted or reversed', () => {
    expect(startValues(5, 'reversed', seededRandom(1))).toEqual([5, 4, 3, 2, 1])
    const random = startValues(50, 'random', seededRandom(1))
    expect(random).not.toEqual(sorted(50))
    expect(random.toSorted((a, b) => a - b)).toEqual(sorted(50))
    const nearly = startValues(50, 'nearly', seededRandom(1))
    const moved = nearly.filter((value, i) => value !== i + 1).length
    expect(moved).toBeGreaterThan(0)
    expect(moved).toBeLessThanOrEqual(10)
    expect(nearly.every((value, i) => Math.abs(value - (i + 1)) <= 5)).toBe(true)
  })
})
