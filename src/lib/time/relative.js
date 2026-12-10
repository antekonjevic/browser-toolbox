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

const WORDS = {
  second: /^(s|sec|secs|seconds?)$/,
  minute: /^(m|min|mins|minutes?)$/,
  hour: /^(h|hr|hrs|hours?)$/,
  day: /^(d|days?)$/,
  week: /^(w|wk|wks|weeks?)$/,
  month: /^(mo|mos|months?)$/,
  year: /^(y|yr|yrs|years?)$/,
}
const NUMBERS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']
const NAMED = { now: [], today: [], tomorrow: [[1, 'day']], yesterday: [[-1, 'day']] }
const STEP = /(\d+(?:\.\d+)?|[a-z]+)\s*([a-z]+)/y

const unitOf = (word) => Object.keys(WORDS).find((unit) => WORDS[unit].test(word))

function amountOf(word) {
  if (word === 'a' || word === 'an') return 1
  const named = NUMBERS.indexOf(word)
  if (named >= 0) return named
  return /^\d/.test(word) ? Number(word) : null
}

/**
 * The steps a relative time asks for, as a list of [amount, unit]: "3 days
 * ago" is [[-3, 'day']], "in 1 week and 2 days" [[1, 'week'], [2, 'day']].
 * Returns null when the text is not a relative time.
 */
export function readRelative(text) {
  let words = text
    .trim()
    .toLowerCase()
    .replace(/[.!]+$/, '')
  if (words in NAMED) return NAMED[words]
  const single = /^(next|last|this)\s+([a-z]+)$/.exec(words)
  if (single) {
    const unit = unitOf(single[2])
    return unit ? [[{ next: 1, last: -1, this: 0 }[single[1]], unit]] : null
  }
  let sign = 0
  const before = /^(in\s+|\+\s*|-\s*)/.exec(words)
  if (before) {
    sign = before[1].startsWith('-') ? -1 : 1
    words = words.slice(before[0].length)
  }
  const after = /\s+(ago|before|earlier|back|from now|from today|later|after|hence)$/.exec(words)
  if (after) {
    // "in 3 days ago" says two things at once.
    if (sign) return null
    sign = /^(ago|before|earlier|back)$/.test(after[1]) ? -1 : 1
    words = words.slice(0, -after[0].length)
  }
  if (!sign) return null
  const steps = []
  const list = words.replace(/,|\band\b/g, ' ')
  let position = 0
  while (position < list.length) {
    if (/\s/.test(list[position])) {
      position += 1
      continue
    }
    STEP.lastIndex = position
    const step = STEP.exec(list)
    const amount = step && amountOf(step[1])
    const unit = step && unitOf(step[2])
    // Part of a month or a year has no fixed length.
    if (amount === null || !unit) return null
    if (!Number.isInteger(amount) && (unit === 'month' || unit === 'year')) return null
    steps.push([sign * amount, unit])
    position = STEP.lastIndex
  }
  return steps.length > 0 ? steps : null
}

const SECONDS = Object.fromEntries(UNITS)

/**
 * A moment moved by the steps of readRelative. Months and years are counted
 * on the calendar (in UTC), and a day of the month that does not exist
 * becomes the last one there is; everything else is a fixed length.
 */
export function shiftMoment(ms, steps) {
  let moved = ms
  for (const [amount, unit] of steps) {
    if (unit !== 'month' && unit !== 'year') {
      moved += amount * SECONDS[unit] * 1000
      continue
    }
    const date = new Date(moved)
    const day = date.getUTCDate()
    date.setUTCDate(1)
    date.setUTCMonth(date.getUTCMonth() + amount * (unit === 'year' ? 12 : 1))
    const length = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate()
    date.setUTCDate(Math.min(day, length))
    moved = date.getTime()
  }
  return moved
}
