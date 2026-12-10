// Windows FILETIME: 100-nanosecond steps since 1 January 1601 (UTC), as a
// whole number of up to 63 bits. Kept as BigInt, since a float cannot hold it.
import { checkCommas } from '#lib/math/check-commas.js'

// The steps between 1601 and 1970.
export const FILETIME_EPOCH = 116_444_736_000_000_000n
export const FILETIME_MAX = 2n ** 63n - 1n

/** A BigInt that counts in steps of 10^-places as a decimal number, without needless zeros. */
export function fixedDecimal(value, places) {
  const size = value < 0n ? -value : value
  const scale = 10n ** BigInt(places)
  const fraction = String(size % scale)
    .padStart(places, '0')
    .replace(/0+$/, '')
  return `${value < 0n ? '-' : ''}${size / scale}${fraction ? `.${fraction}` : ''}`
}

/**
 * A decimal number as a BigInt counting steps of 10^-places; digits past that
 * are dropped. Null when it is not a number; a comma that is no thousands
 * separator is refused.
 */
export function readFixedDecimal(text, places) {
  checkCommas(text)
  const parts = /^(-?)(\d+)(?:\.(\d+))?$/.exec(text.replace(/[\s,_]/g, ''))
  if (!parts) return null
  const value = BigInt(parts[2] + (parts[3] ?? '').padEnd(places, '0').slice(0, places))
  return parts[1] ? -value : value
}
