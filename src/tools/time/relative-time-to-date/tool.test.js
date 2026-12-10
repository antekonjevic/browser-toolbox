import { afterEach, describe, expect, it, vi } from 'vitest'
import { run } from './tool.js'

describe('relative time to date', () => {
  afterEach(() => vi.useRealTimers())

  it('counts from now, to the second, when no date is given', () => {
    vi.useFakeTimers({ now: Date.parse('2026-12-09T10:20:30.456Z') })
    const options = { from: ' ', format: 'iso', zone: 'UTC' }
    expect(run('now\n3 days ago\nin 2 hours', options)).toBe(
      '2026-12-09T10:20:30Z\n2026-12-06T10:20:30Z\n2026-12-09T12:20:30Z',
    )
  })
})
