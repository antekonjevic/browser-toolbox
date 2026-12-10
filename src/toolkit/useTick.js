import { useEffect, useEffectEvent, useState } from 'react'

/**
 * Calls `onTick` right after the page is ready and then every `every`
 * milliseconds, for as long as `active` is true. Only in the browser: nothing
 * that depends on the time is drawn while the pages are built.
 */
export function useTick(active, every, onTick) {
  const tick = useEffectEvent(onTick)
  useEffect(() => {
    if (!active) return undefined
    const first = setTimeout(tick, 0)
    const timer = setInterval(tick, every)
    return () => {
      clearTimeout(first)
      clearInterval(timer)
    }
  }, [active, every])
}

/**
 * The current time in milliseconds, kept fresh while `active`. It is null
 * until the first tick, and stays at its last value once it is not active.
 */
export function useNow(active = true, every = 1000) {
  const [now, setNow] = useState(null)
  useTick(active, every, () => setNow(Date.now()))
  return now
}
