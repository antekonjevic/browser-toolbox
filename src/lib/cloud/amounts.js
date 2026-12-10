// Times and data sizes the way capacity sums are read: "250 ms", "1 minute 40 seconds", "1.8 TB".
import { spellDuration } from '#lib/time/durations.js'
import { formatNumber } from '#toolkit/format.js'

/** A wait in words: milliseconds below a second, then seconds, minutes, hours and days. */
export function waitText(seconds) {
  if (seconds < 1) return `${formatNumber(seconds * 1000, 3)} ms`
  return spellDuration(seconds)
}

const SIZES = ['MB', 'GB', 'TB', 'PB']

/** An amount of data given in megabytes, in the unit that fits it. A GB is 1,000 MB. */
export function dataText(megabytes) {
  const power = Math.min(
    megabytes < 1000 ? 0 : Math.floor(Math.log10(megabytes) / 3),
    SIZES.length - 1,
  )
  return `${formatNumber(megabytes / 1000 ** power, 1)} ${SIZES[power]}`
}
