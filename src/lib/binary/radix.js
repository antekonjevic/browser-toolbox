// Whole numbers in any base from 2 to 36, of any size (BigInt).
import { ToolError } from '#toolkit/tool-error.js'

const DIGITS = '0123456789abcdefghijklmnopqrstuvwxyz'
const PREFIXES = { 2: /^0b/i, 8: /^0o/i, 16: /^(0x|#)/i }

export const BASE_NAMES = { 2: 'binary', 8: 'octal', 10: 'decimal', 16: 'hex' }

/** "binary", "hex", or "base 36". */
export const baseName = (base) => BASE_NAMES[base] ?? `base ${base}`

/**
 * Reads a whole number written in `base`. Spaces, underscores and (in
 * decimal) commas between digits are ignored, and so are the prefixes 0b, 0o
 * and 0x (or #) that match the base.
 */
export function parseInteger(text, base) {
  let clean = text.trim().replace(base === 10 ? /[\s_,]/g : /[\s_]/g, '')
  const negative = clean.startsWith('-')
  if (negative || clean.startsWith('+')) clean = clean.slice(1)
  if (PREFIXES[base]) clean = clean.replace(PREFIXES[base], '')
  const digits = clean.toLowerCase()
  const allowed = DIGITS.slice(0, base)
  if (digits === '' || [...digits].some((digit) => !allowed.includes(digit))) {
    const hint = digits.includes('.') ? ' Only whole numbers can be converted.' : ''
    throw new ToolError(`“${text.trim()}” is not a ${baseName(base)} number.${hint}`)
  }
  const big = BigInt(base)
  let value = 0n
  for (const digit of digits) value = value * big + BigInt(allowed.indexOf(digit))
  return negative ? -value : value
}

/** Writes a whole number in `base`, in lowercase unless asked otherwise. */
export function formatInteger(value, base, { uppercase = false } = {}) {
  const text = value.toString(base)
  return uppercase ? text.toUpperCase() : text
}

/**
 * Converts one number per line, keeping blank lines. Errors name the line
 * when there is more than one.
 */
export function convertLines(input, from, to, options) {
  const lines = input.split(/\r?\n/)
  return lines
    .map((line, i) => {
      if (line.trim() === '') return ''
      try {
        return formatInteger(parseInteger(line, from), to, options)
      } catch (error) {
        if (lines.length > 1) error.message = `Line ${i + 1}: ${error.message}`
        throw error
      }
    })
    .join('\n')
}
