// Number display in fixed English format.
import { ToolError } from './tool-error.js'

/**
 * Formats a number with thousands separators and up to `decimals` decimal
 * places. A value that rounds to zero never shows as "-0".
 */
export function formatNumber(value, decimals = 6) {
  return new Intl.NumberFormat('en-US', {
    maximumFractionDigits: decimals,
    signDisplay: 'negative',
  }).format(value)
}

/** Returns the value, or throws a ToolError when a result overflowed or is undefined. */
export function finite(value) {
  if (!Number.isFinite(value)) throw new ToolError('The result is too large to show.')
  return value
}

/**
 * A number the way an output asks for it. `decimals` is the most decimal
 * places; with `fixed` it is always that many (money). `significant` counts
 * digits from the first one that is not zero, for results that can be very
 * large or very small (unit conversions); a whole number is never cut short.
 */
export function formatOutput(output, value) {
  if (output.fixed) {
    return new Intl.NumberFormat('en-US', {
      minimumFractionDigits: output.decimals,
      maximumFractionDigits: output.decimals,
      signDisplay: 'negative',
    }).format(value)
  }
  if (output.significant && !(Number.isInteger(value) && Math.abs(value) <= 2 ** 53)) {
    return new Intl.NumberFormat('en-US', {
      maximumSignificantDigits: output.significant,
      signDisplay: 'negative',
    }).format(value)
  }
  return formatNumber(value, output.decimals)
}

/**
 * Shows a calculator result the way the page and the tests expect it. A suffix
 * carries its own spacing: '%' and 'rem' attach, ' kg' has a space.
 */
export function formatResult(output, value) {
  if (value === undefined || value === null) return '—'
  const text = typeof value === 'number' ? formatOutput(output, value) : String(value)
  return text + (output.suffix ?? '')
}

const SIZE_UNITS = ['KB', 'MB', 'GB']

/** A file size: "512 bytes", "12.3 KB", "4.5 MB". A KB is 1,024 bytes. */
export function formatSize(bytes) {
  if (bytes < 1024) return `${formatNumber(bytes)} byte${bytes === 1 ? '' : 's'}`
  const power = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), SIZE_UNITS.length)
  return `${formatNumber(bytes / 1024 ** power, 1)} ${SIZE_UNITS[power - 1]}`
}
