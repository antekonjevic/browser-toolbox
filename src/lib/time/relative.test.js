import { describe, expect, it } from 'vitest'
import { relativeTime } from './relative.js'

const NOW = Date.UTC(2026, 11, 8, 12, 0, 0)
const at = (iso) => Date.parse(iso) / 1000

describe('relativeTime', () => {
  it.each([
    ['2026-12-08T12:00:00Z', 'now'],
    ['2026-12-08T12:00:30Z', 'in 30 seconds'],
    ['2026-12-08T11:55:00Z', '5 minutes ago'],
    ['2026-12-08T15:00:00Z', 'in 3 hours'],
    ['2026-12-09T12:00:00Z', 'tomorrow'],
    ['2026-12-22T12:00:00Z', 'in 2 weeks'],
    ['2026-09-08T12:00:00Z', '3 months ago'],
    ['2036-01-01T00:00:00Z', 'in 9 years'],
  ])('%s is %s', (iso, words) => {
    expect(relativeTime(at(iso), NOW)).toBe(words)
  })
})
