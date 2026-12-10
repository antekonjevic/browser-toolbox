import { afterEach, describe, expect, it, vi } from 'vitest'
import { run } from './tool.js'

describe('Zulu to local time', () => {
  afterEach(() => vi.useRealTimers())

  it('puts a time alone, and a group without a month, on today (UTC)', () => {
    vi.useFakeTimers({ now: Date.parse('2026-12-09T23:20:30Z') })
    expect(run('1330Z\n2345\n091330Z', { zone: 'Zagreb', format: 'plain' })).toBe(
      'Wed 9 Dec 2026, 14:30 (UTC+1)\nThu 10 Dec 2026, 00:45 (UTC+1)\nWed 9 Dec 2026, 14:30 (UTC+1)',
    )
    expect(run('1330Z', { zone: '', format: 'iso' })).toBe('2026-12-09T13:30:00Z')
  })

  it('follows summer time on the day itself', () => {
    vi.useFakeTimers({ now: Date.parse('2026-07-01T10:00:00Z') })
    expect(run('1330Z', { zone: 'Zagreb', format: 'time' })).toBe('15:30')
    expect(run('2330Z', { zone: 'Zagreb', format: 'time12' })).toBe('1:30 AM (next day)')
  })
})
