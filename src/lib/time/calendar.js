// The days of a month laid out in weeks, for a calendar on a page.

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

/** The names of the seven weekdays, from the day a week starts on (0 is Sunday). */
export function weekdayNames(weekStart) {
  return WEEKDAYS.map((_, index) => {
    const long = WEEKDAYS[(index + weekStart) % 7]
    return { long, short: long.slice(0, 3) }
  })
}

/**
 * The weeks of a month (0 is January): rows of seven, with the day of the
 * month, or null where a week holds days of the month before or after.
 */
export function monthWeeks(year, month, weekStart) {
  const firstWeekday = new Date(Date.UTC(year, month, 1)).getUTCDay()
  const length = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  const days = Array.from({ length: (firstWeekday - weekStart + 7) % 7 }, () => null)
  for (let day = 1; day <= length; day++) days.push(day)
  while (days.length % 7 !== 0) days.push(null)
  const weeks = []
  for (let start = 0; start < days.length; start += 7) weeks.push(days.slice(start, start + 7))
  return weeks
}
