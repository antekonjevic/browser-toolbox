// Exact fractions (BigInt): reading, the four operations, and writing.
import { ToolError } from '#toolkit/tool-error.js'
import { gcd } from './integers.js'

const MOST_DIGITS = 30

/** A fraction in lowest terms, the sign on top. */
export function fraction(top, bottom = 1n) {
  if (bottom === 0n) throw new ToolError('A fraction cannot have 0 below the line.')
  const common = gcd(top, bottom)
  const sign = bottom < 0n ? -1n : 1n
  return { top: (sign * top) / common, bottom: (sign * bottom) / common }
}

const SHAPES = [
  // 1 1/2, -2 3/4
  [
    /^([+-]?)(\d+)\s+(\d+)\s*\/\s*(\d+)$/,
    (sign, whole, top, bottom) => [
      BigInt(whole) * BigInt(bottom) + BigInt(top),
      BigInt(bottom),
      sign,
    ],
  ],
  // 3/4, -3/4, 6 / -8
  [
    /^([+-]?)(\d+)\s*\/\s*([+-]?)(\d+)$/,
    (sign, top, under, bottom) => [
      BigInt(top),
      BigInt(bottom),
      sign === under || (sign !== '-' && under !== '-') ? '' : '-',
    ],
  ],
  // 2, 0.75, .5
  [
    /^([+-]?)(\d*)\.?(\d*)$/,
    (sign, whole, decimals) => [BigInt(whole + decimals), 10n ** BigInt(decimals.length), sign],
  ],
]

/**
 * Reads "3/4", "-3/4", a mixed number "1 1/2", a whole number or a decimal
 * "0.75". `name` says which field it is in an error.
 */
export function readFraction(text, name = 'That') {
  const clean = text
    .trim()
    .replace(/\u{2212}/gu, '-')
    .replace(/[\u{2044}\u{2215}\u{f7}]/gu, '/')
  if (clean === '') throw new ToolError(`${name} is empty. Write it as 3/4, 1 1/2 or 0.75.`)
  for (const [shape, read] of SHAPES) {
    const parts = shape.exec(clean)
    if (!parts || !/\d/.test(clean)) continue
    if (clean.replace(/\D/g, '').length > MOST_DIGITS) {
      throw new ToolError(`${name} has more than ${MOST_DIGITS} digits.`)
    }
    const [top, bottom, sign] = read(...parts.slice(1))
    if (bottom === 0n) throw new ToolError(`${name} has 0 below the line.`)
    return fraction(sign === '-' ? -top : top, bottom)
  }
  throw new ToolError(
    `\u{201c}${text.trim()}\u{201d} is not a fraction. Write it as 3/4, 1 1/2 or 0.75.`,
  )
}

export const add = (a, b) => fraction(a.top * b.bottom + b.top * a.bottom, a.bottom * b.bottom)
export const subtract = (a, b) => fraction(a.top * b.bottom - b.top * a.bottom, a.bottom * b.bottom)
export const multiply = (a, b) => fraction(a.top * b.top, a.bottom * b.bottom)

export function divide(a, b) {
  if (b.top === 0n) throw new ToolError('Dividing by 0 has no answer.')
  return fraction(a.top * b.bottom, a.bottom * b.top)
}

/** "3/4", or "5" when nothing is left below the line. */
export const fractionText = ({ top, bottom }) => (bottom === 1n ? `${top}` : `${top}/${bottom}`)

/** As a mixed number: 7/4 is "1 3/4", -7/4 is "-1 3/4", 3/4 stays "3/4". */
export function mixedText({ top, bottom }) {
  const size = top < 0n ? -top : top
  const whole = size / bottom
  const rest = size % bottom
  if (whole === 0n || rest === 0n) return fractionText({ top, bottom })
  return `${top < 0n ? '-' : ''}${whole} ${rest}/${bottom}`
}

/** The value as a number, right to the last digit a number holds. */
export function toNumber({ top, bottom }) {
  // Seventeen digits after the point of the size, then the point back in place.
  const digits = BigInt(Math.max(0, String(bottom).length - String(top).length) + 18)
  const scaled = (top * 10n ** digits) / bottom
  return Number(`${scaled}e-${digits}`)
}

/**
 * The digits after the point: those that come once, and the block that then
 * repeats for ever (empty when the decimal ends). Null when the block is longer
 * than `most` digits.
 */
export function repeating({ top, bottom }, most = 60) {
  let rest = (top < 0n ? -top : top) % bottom
  const seen = new Map()
  let digits = ''
  while (rest !== 0n && !seen.has(rest)) {
    if (digits.length > most * 2) return null
    seen.set(rest, digits.length)
    rest *= 10n
    digits += rest / bottom
    rest %= bottom
  }
  if (rest === 0n) return { once: digits, block: '' }
  const start = seen.get(rest)
  if (digits.length - start > most) return null
  return { once: digits.slice(0, start), block: digits.slice(start) }
}
