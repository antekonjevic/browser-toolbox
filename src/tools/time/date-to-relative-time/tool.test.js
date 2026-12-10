import { afterEach, describe, expect, it, vi } from 'vitest'
import { run } from './tool.js'

describe('date to relative time', () => {
  afterEach(() => vi.useRealTimers())

  it('counts from now when no date is given', () => {
    vi.useFakeTimers({ now: Date.parse('2026-12-09T10:20:30Z') })
    expect(run('2026-12-06 10:20:30\n2026-12-09 12:20:30', { from: '', zone: 'UTC' })).toBe(
      '3 days ago\nin 2 hours',
    )
  })
})
