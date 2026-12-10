// Times of day, in the 12-hour form (2:30 PM) and the 24-hour form (14:30, 1430).

const TWELVE = /^(\d{1,2})(?:[:.](\d{2}))?(?:[:.](\d{2}))?\s*([ap])\.?\s*m\.?$/i
const TWENTY_FOUR = /^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(?:z|zulu|h|hrs|hours)?$/i
const COMPACT = /^(\d{1,2})(\d{2})(\d{2})?\s*(?:z|zulu|h|hrs|hours)?$/i
const NAMED = { noon: 12, midday: 12, midnight: 0 }

/**
 * A time of day in any common form: "2:30 PM", "2pm", "14:30", "1430",
 * "0930 hours", "1430Z", "noon". Returns { hour (0 to 23), minute, second,
 * seconds (whether they were written) }, or null when the text is not a time.
 */
export function readClock(text) {
  const trimmed = text.trim()
  const named = NAMED[trimmed.toLowerCase()]
  if (named !== undefined) return { hour: named, minute: 0, second: 0, seconds: false }
  const twelve = TWELVE.exec(trimmed)
  const parts = twelve ?? TWENTY_FOUR.exec(trimmed) ?? COMPACT.exec(trimmed)
  if (!parts) return null
  let hour = Number(parts[1])
  const minute = Number(parts[2] ?? 0)
  const second = Number(parts[3] ?? 0)
  if (minute > 59 || second > 59) return null
  if (twelve) {
    if (hour < 1 || hour > 12) return null
    // 12 AM is midnight and 12 PM is noon.
    hour = (hour % 12) + (twelve[4].toLowerCase() === 'p' ? 12 : 0)
  } else if (hour === 24 && minute === 0 && second === 0) {
    // 2400 is the end of the day: the same moment on the clock as 0000.
    hour = 0
  } else if (hour > 23) {
    return null
  }
  return { hour, minute, second, seconds: parts[3] !== undefined }
}

const two = (n) => String(n).padStart(2, '0')

/** "1430", or with `colon` "14:30"; seconds follow when they were written. */
export function militaryTime({ hour, minute, second, seconds }, colon = false) {
  const parts = [two(hour), two(minute), ...(seconds ? [two(second)] : [])]
  return parts.join(colon ? ':' : '')
}

/** "2:30 PM"; seconds follow the minutes when they were written. */
export function standardTime({ hour, minute, second, seconds }) {
  const clock = `${hour % 12 || 12}:${two(minute)}${seconds ? `:${two(second)}` : ''}`
  return `${clock} ${hour < 12 ? 'AM' : 'PM'}`
}
