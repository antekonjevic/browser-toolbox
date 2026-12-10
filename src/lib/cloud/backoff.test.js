import { describe, expect, it } from 'vitest'
import { seededRandom } from '#lib/crypto/random.js'
import { backoffPlan } from './backoff.js'

const waits = (rows) => rows.map((row) => row.wait)
// A random source that always gives the same share of its range.
const always = (share) => ({ int: (max) => Math.floor(share * max) })

describe('backoffPlan', () => {
  it('doubles the wait without jitter', () => {
    const rows = backoffPlan({ base: 100, retries: 5 })
    expect(waits(rows)).toEqual([100, 200, 400, 800, 1600])
    expect(rows.map((row) => row.total)).toEqual([100, 300, 700, 1500, 3100])
    expect(rows[2]).toEqual({ retry: 3, least: 400, most: 400, wait: 400, total: 700 })
  })

  it('multiplies by another factor and stops at the cap', () => {
    expect(waits(backoffPlan({ base: 1, factor: 3, cap: 50, retries: 6 }))).toEqual([
      1, 3, 9, 27, 50, 50,
    ])
    expect(waits(backoffPlan({ base: 10, factor: 1, retries: 3 }))).toEqual([10, 10, 10])
    expect(waits(backoffPlan({ base: 100, cap: 40, retries: 2 }))).toEqual([40, 40])
  })

  it('draws a full jitter wait from 0 to the wait', () => {
    const low = backoffPlan({ base: 100, cap: 500, retries: 4, jitter: 'full' }, always(0))
    expect(waits(low)).toEqual([0, 0, 0, 0])
    const half = backoffPlan({ base: 100, cap: 500, retries: 4, jitter: 'full' }, always(0.5))
    expect(waits(half)).toEqual([50, 100, 200, 250])
    expect(half.map((row) => [row.least, row.most])).toEqual([
      [0, 100],
      [0, 200],
      [0, 400],
      [0, 500],
    ])
  })

  it('keeps half of an equal jitter wait fixed', () => {
    const rows = backoffPlan({ base: 100, retries: 3, jitter: 'equal' }, always(0.5))
    expect(waits(rows)).toEqual([75, 150, 300])
    expect(rows.map((row) => [row.least, row.most])).toEqual([
      [50, 100],
      [100, 200],
      [200, 400],
    ])
    expect(waits(backoffPlan({ base: 100, retries: 2, jitter: 'equal' }, always(0)))).toEqual([
      50, 100,
    ])
  })

  it('draws a decorrelated wait from the base to three times the last wait', () => {
    const low = backoffPlan({ base: 100, cap: 2000, retries: 3, jitter: 'decorrelated' }, always(0))
    expect(waits(low)).toEqual([100, 100, 100])
    // Halfway from 100 to 300 is 200, halfway from 100 to 600 is 350, and so on.
    const half = backoffPlan(
      { base: 100, cap: 2000, retries: 5, jitter: 'decorrelated' },
      always(0.5),
    )
    expect(waits(half)).toEqual([200, 350, 575, 912.5, 1418.75])
    expect(half.map((row) => [row.least, row.most])).toEqual([
      [100, 300],
      [100, 900],
      [100, 2000],
      [100, 2000],
      [100, 2000],
    ])
    expect(half.at(-1).total).toBe(3456.25)
    // A cap below the base is still the most any wait can be.
    expect(
      backoffPlan({ base: 100, cap: 60, retries: 2, jitter: 'decorrelated' }, always(0.5)),
    ).toEqual([
      { retry: 1, least: 60, most: 60, wait: 60, total: 60 },
      { retry: 2, least: 60, most: 60, wait: 60, total: 120 },
    ])
  })

  it('stays inside its range with real randomness, and repeats for a seed', () => {
    for (const jitter of ['full', 'equal', 'decorrelated']) {
      const settings = { base: 100, cap: 5000, retries: 30, jitter }
      const rows = backoffPlan(settings, seededRandom(7))
      for (const row of rows) {
        expect(row.wait).toBeGreaterThanOrEqual(row.least)
        expect(row.wait).toBeLessThanOrEqual(row.most)
      }
      expect(backoffPlan(settings, seededRandom(7))).toEqual(rows)
      expect(backoffPlan(settings, seededRandom(8))).not.toEqual(rows)
    }
  })
})
