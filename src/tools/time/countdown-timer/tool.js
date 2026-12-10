// A countdown for a length of time, or to a date and time.
import { readDuration } from '#lib/time/durations.js'
import { STOPPED, elapsedMs, pauseTimer, startTimer } from '#lib/time/timer.js'
import { localZone, readWallTime, zoneStamp } from '#lib/time/zones.js'
import { ToolError } from '#toolkit/tool-error.js'

export const MODE_FIELD = {
  id: 'mode',
  type: 'segmented',
  label: 'Count down',
  data: [
    { value: 'length', label: 'For a length of time' },
    { value: 'until', label: 'To a date and time' },
  ],
  default: 'length',
}

export const SOUND_FIELD = { id: 'sound', type: 'switch', label: 'Beep at the end', default: true }

export const DEFAULT_LENGTH = '5 minutes'

/**
 * The milliseconds to count down from `now`: a length such as "25m", "1h 30m"
 * or "1:30:00" (a number alone is minutes), or the time left until a date and
 * time on this computer's clock.
 */
export function readGoal({ mode, length, until }, now) {
  if (mode === 'until') {
    const wall = readWallTime(until)
    if (!wall) throw new ToolError('Choose the date and the time to count down to.')
    const { year, month, day, hour, minute, second } = wall
    const at = new Date(year, month - 1, day, hour, minute, second).getTime()
    if (at <= now) {
      throw new ToolError('That date and time have passed. Choose one that is still to come.')
    }
    return at - now
  }
  const text = length.trim()
  if (text === '') {
    throw new ToolError('Type how long to count down, such as 5 minutes, 1h 30m or 90s.')
  }
  const seconds = /^\d+(\.\d+)?$/.test(text) ? Number(text) * 60 : readDuration(text)
  if (seconds <= 0) throw new ToolError('Type a length of time longer than zero.')
  return Math.round(seconds * 1000)
}

/** A countdown of `total` milliseconds that starts now. */
export const startCount = (total, now) => ({
  total,
  timer: startTimer(STOPPED, now),
  done: false,
})

export const timeLeft = (count, now) => Math.max(0, count.total - elapsedMs(count.timer, now))

export const pauseCount = (count, now) => ({ ...count, timer: pauseTimer(count.timer, now) })

export const resumeCount = (count, now) => ({ ...count, timer: startTimer(count.timer, now) })

/** The countdown as it is at a tick: done, and stopped, once nothing is left. */
export function settle(count, now) {
  if (count.done || timeLeft(count, now) > 0) return count
  return { ...count, timer: pauseTimer(count.timer, now), done: true }
}

/** What a countdown is doing, in words. */
export function statusText(count, now) {
  if (count.done) return 'Time is up'
  if (!count.timer.running) return 'Paused'
  return `Ends ${zoneStamp(now + timeLeft(count, now), localZone())}`
}
