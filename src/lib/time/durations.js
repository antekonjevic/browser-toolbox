// Lengths of time as people write them: "1h 30m", "90 minutes", "1:30:00".
import { ToolError } from '#toolkit/tool-error.js'

// Longest first. Months and years are missing on purpose: they have no fixed length.
const UNITS = [
  ['week', 604_800, /^(w|wk|wks|weeks?)$/],
  ['day', 86_400, /^(d|days?)$/],
  ['hour', 3600, /^(h|hr|hrs|hours?)$/],
  ['minute', 60, /^(m|min|mins|minutes?)$/],
  ['second', 1, /^(s|sec|secs|seconds?)$/],
  ['millisecond', 0.001, /^(ms|msec|msecs|milliseconds?)$/],
]

const CLOCK = /^(\d+):([0-5]?\d)(?::([0-5]?\d(?:\.\d+)?))?$/
const PART = /(\d+(?:\.\d+)?)\s*([a-z]+)/y

/**
 * Seconds in a written length of time. A clock form is hours and minutes
 * ("1:30"), with seconds when there are three parts ("1:30:15").
 */
export function readDuration(text) {
  const trimmed = text.trim().toLowerCase()
  const problem = (why) =>
    new ToolError(
      `“${text.trim()}” is not a length of time${why}. Write it as 1h 30m, 90 minutes, 2 days 4 hours or 1:30:00.`,
    )
  const clock = CLOCK.exec(trimmed)
  if (clock) return Number(clock[1]) * 3600 + Number(clock[2]) * 60 + Number(clock[3] ?? 0)
  if (/^\d+(\.\d+)?$/.test(trimmed)) throw problem(': say which unit the number counts')
  let seconds = 0
  let position = 0
  // Parts follow each other with spaces, commas or "and" between them.
  const words = trimmed.replace(/,|\band\b/g, ' ')
  while (position < words.length) {
    if (/\s/.test(words[position])) {
      position += 1
      continue
    }
    PART.lastIndex = position
    const part = PART.exec(words)
    const unit = part && UNITS.find(([, , pattern]) => pattern.test(part[2]))
    if (!unit) {
      throw problem(
        /\b(mo|months?|y|yrs?|years?)\b/.test(words)
          ? ': months and years have no fixed length'
          : '',
      )
    }
    seconds += Number(part[1]) * unit[1]
    position = PART.lastIndex
  }
  if (position === 0) throw problem('')
  return seconds
}

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`

/** 8100 → "2 hours 15 minutes"; days, hours, minutes and seconds, without the parts that are zero. */
export function spellDuration(seconds) {
  const sign = seconds < 0 ? 'minus ' : ''
  // To the millisecond, so that 0.1 + 0.2 seconds stays 0.3.
  let rest = Math.round(Math.abs(seconds) * 1000) / 1000
  const parts = []
  for (const [name, size] of UNITS.slice(1, 4)) {
    const count = Math.floor(rest / size)
    rest = Math.round((rest - count * size) * 1000) / 1000
    if (count > 0) parts.push(plural(count, name))
  }
  if (rest > 0 || parts.length === 0) parts.push(plural(rest, 'second'))
  return sign + parts.join(' ')
}

const two = (n) => String(n).padStart(2, '0')

/** 8100 → "2:15:00": hours, minutes and whole seconds; the hours can pass 24. */
export function clockDuration(seconds) {
  const whole = Math.round(Math.abs(seconds))
  const clock = `${Math.floor(whole / 3600)}:${two(Math.floor((whole % 3600) / 60))}:${two(whole % 60)}`
  return seconds < 0 && whole > 0 ? `-${clock}` : clock
}
