import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useNow, useTick } from './useTick.js'

const START = Date.parse('2026-01-31T13:30:00Z')
const pass = (ms) => act(() => vi.advanceTimersByTime(ms))

describe('useTick', () => {
  beforeEach(() => vi.useFakeTimers({ now: START }))
  afterEach(() => vi.useRealTimers())

  it('ticks at once and then at its pace, with the newest function', () => {
    const calls = []
    const { rerender, unmount } = renderHook(
      ({ name }) => useTick(true, 1000, () => calls.push(name)),
      { initialProps: { name: 'a' } },
    )
    expect(calls).toEqual([])
    pass(0)
    expect(calls).toEqual(['a'])
    rerender({ name: 'b' })
    pass(2000)
    expect(calls).toEqual(['a', 'b', 'b'])
    unmount()
    pass(5000)
    expect(calls).toHaveLength(3)
  })

  it('stops when it is not active, also before its first tick', () => {
    const onTick = vi.fn()
    const { rerender } = renderHook(({ active }) => useTick(active, 100, onTick), {
      initialProps: { active: true },
    })
    rerender({ active: false })
    pass(1000)
    expect(onTick).not.toHaveBeenCalled()
    rerender({ active: true })
    pass(250)
    expect(onTick).toHaveBeenCalledTimes(3)
  })
})

describe('useNow', () => {
  beforeEach(() => vi.useFakeTimers({ now: START }))
  afterEach(() => vi.useRealTimers())

  it('is empty until the page is ready, then follows the clock', () => {
    const { result } = renderHook(() => useNow())
    expect(result.current).toBeNull()
    pass(0)
    expect(result.current).toBe(START)
    pass(3000)
    expect(result.current).toBe(START + 3000)
  })

  it('keeps its last value while it is not active', () => {
    const { result, rerender } = renderHook(({ active }) => useNow(active, 200), {
      initialProps: { active: true },
    })
    pass(400)
    expect(result.current).toBe(START + 400)
    rerender({ active: false })
    pass(5000)
    expect(result.current).toBe(START + 400)
  })
})
