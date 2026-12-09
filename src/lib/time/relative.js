// Times in words, relative to now.

// Longest first; a month is 30 days and a year 365, which is close enough for "in 3 months".
const UNITS = [
  ['year', 31536000],
  ['month', 2592000],
  ['week', 604800],
  ['day', 86400],
  ['hour', 3600],
  ['minute', 60],
  ['second', 1],
]

/** "in 3 days", "2 hours ago", "now". `seconds` is a Unix time; `now` is in milliseconds. */
export function relativeTime(seconds, now) {
  const diff = seconds - now / 1000
  const [unit, size] = UNITS.find(([, size]) => Math.abs(diff) >= size) ?? UNITS.at(-1)
  return new Intl.RelativeTimeFormat('en', { numeric: 'auto' }).format(
    Math.round(diff / size),
    unit,
  )
}
