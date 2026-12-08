import { describe, expect, it } from 'vitest'
import { claimTimes, formatUtc, relativeTime, tokenStatus } from './tool.js'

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

describe('formatUtc', () => {
  it('drops the T and the milliseconds', () => {
    expect(formatUtc(1765152000)).toBe('2025-12-08 00:00:00 UTC')
  })
})

describe('claimTimes', () => {
  it('describes iat, nbf and exp in order', () => {
    const times = claimTimes(
      { exp: 2082758400, iat: 1765152000, nbf: 1765152000 },
      NOW,
      'Europe/Zagreb',
    )
    expect(times.map((time) => time.claim)).toEqual(['iat', 'nbf', 'exp'])
    expect(times[2]).toEqual({
      claim: 'exp',
      label: 'Expires',
      utc: '2036-01-01 00:00:00 UTC',
      local: expect.stringMatching(/^Jan 1, 2036, 1:00:00\sAM GMT\+1$/),
      relative: 'in 9 years',
    })
  })

  it('skips claims that are not usable times, and payloads that are not objects', () => {
    expect(claimTimes({ exp: '2036', iat: 1e20 }, NOW)).toEqual([])
    expect(claimTimes(null, NOW)).toEqual([])
    expect(claimTimes('text', NOW)).toEqual([])
  })
})

describe('tokenStatus', () => {
  it.each([
    [{ exp: at('2026-12-08T11:00:00Z') }, true, 'Expired 1 hour ago.'],
    [{ exp: at('2026-12-08T12:00:00Z') }, true, 'Expired now.'],
    [{ nbf: at('2026-12-10T12:00:00Z') }, true, 'Not valid yet: it becomes valid in 2 days.'],
    [
      { nbf: at('2026-12-08T12:00:00Z'), exp: at('2027-01-08T12:00:00Z') },
      false,
      'Not expired: it expires next month.',
    ],
    [{ sub: 'x' }, false, 'This token has no expiry time (exp claim).'],
    [null, false, 'This token has no expiry time (exp claim).'],
  ])('%j', (payload, expired, text) => {
    expect(tokenStatus(payload, NOW)).toEqual({ expired, text })
  })
})
