import { afterEach, describe, expect, it, vi } from 'vitest'
import { run } from './tool.js'

describe('local to Zulu time', () => {
  afterEach(() => vi.useRealTimers())

  it('puts a time alone on today in the zone', () => {
    // 23:20 UTC on 9 December is already the 10th in Zagreb.
    vi.useFakeTimers({ now: Date.parse('2026-12-09T23:20:30Z') })
    expect(run('2:30 PM\n0030', { zone: 'Zagreb', format: 'iso' })).toBe(
      '2026-12-10T13:30:00Z\n2026-12-09T23:30:00Z',
    )
    expect(run('2:30 PM\n0030', { zone: 'Zagreb', format: 'dtg' })).toBe(
      '101330ZDEC26\n092330ZDEC26',
    )
    expect(run('2:30 PM', { zone: '', format: 'iso' })).toBe('2026-12-09T14:30:00Z')
  })

  it('follows summer time on the day itself', () => {
    vi.useFakeTimers({ now: Date.parse('2026-07-01T10:00:00Z') })
    expect(run('2:30 PM', { zone: 'Zagreb', format: 'time' })).toBe('1230Z')
  })
})
