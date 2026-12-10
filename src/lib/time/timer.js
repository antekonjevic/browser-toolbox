// A clock that can be started and paused, for the timers. It keeps the moment
// it was started at, not a count of ticks, so a tab that sleeps loses no time.

export const STOPPED = { running: false, since: null, banked: 0 }

export const startTimer = (timer, now) =>
  timer.running ? timer : { running: true, since: now, banked: timer.banked }

/** The milliseconds a timer has run, pauses left out. */
export const elapsedMs = (timer, now) =>
  timer.banked + (timer.running ? Math.max(0, now - timer.since) : 0)

export const pauseTimer = (timer, now) =>
  timer.running ? { running: false, since: null, banked: elapsedMs(timer, now) } : timer

const two = (n) => String(n).padStart(2, '0')

/**
 * A length of time as a timer shows it: "02:03", "1:02:03" or "2d 01:02:03".
 * With `up` a started second counts as a whole one, as a countdown wants it;
 * with `hundredths` the time ends in ".45".
 */
export function timerText(ms, { up = false, hundredths = false } = {}) {
  const size = Math.max(0, ms)
  const seconds = up ? Math.ceil(size / 1000) : Math.floor(size / 1000)
  const days = Math.floor(seconds / 86_400)
  const hours = Math.floor((seconds % 86_400) / 3600)
  const head = days > 0 ? `${days}d ${two(hours)}:` : hours > 0 ? `${hours}:` : ''
  const fraction = hundredths ? `.${two(Math.floor((size % 1000) / 10))}` : ''
  return `${head}${two(Math.floor((seconds % 3600) / 60))}:${two(seconds % 60)}${fraction}`
}
