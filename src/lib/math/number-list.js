// A list of numbers that somebody typed or pasted.
import { ToolError } from '#toolkit/tool-error.js'

export const MOST_NUMBERS = 100_000

/** What the page says under a field that takes such a list. */
export const LIST_HINT =
  'Separate the numbers with spaces, commas or new lines. Write decimals with a point: 1.5'

/** The same for a list of whole numbers. */
export const WHOLE_HINT =
  'Two or more whole numbers, with spaces, commas or new lines between them.'

const NUMBER = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i
const WHOLE = /^[+-]?\d+$/

/**
 * Reads numbers separated by spaces, new lines, semicolons or commas. A comma
 * directly between two digits separates numbers only when nothing else does
 * ("12,18,24"). Next to spaces or lines it may be a decimal comma or stand
 * between thousands ("1,5 2,5", "1,234 5,678"), and that is not guessed at.
 * With `whole` the numbers must be whole, and they come back as BigInt.
 */
export function readNumbers(text, { whole = false, fewest = 1 } = {}) {
  const clean = text.trim().replace(/\u{2212}/gu, '-')
  const tight = /\d,\d/.exec(clean)
  if (tight && /[\s;]/.test(clean)) {
    const [unclear] = /[\d.]*\d,\d[\d.,]*/.exec(clean)
    throw new ToolError(
      `\u{201c}${unclear}\u{201d} is unclear: one number or several? Put a space after a comma between numbers, write decimals with a point (1.5) and leave out commas between thousands.`,
    )
  }
  const pieces = clean.split(/[\s,;]+/).filter((piece) => piece !== '')
  if (pieces.length < fewest) {
    throw new ToolError(
      fewest === 1 ? 'Enter at least one number.' : `Enter ${fewest} numbers or more.`,
    )
  }
  if (pieces.length > MOST_NUMBERS) {
    throw new ToolError(`That is more than ${MOST_NUMBERS.toLocaleString('en-US')} numbers.`)
  }
  return pieces.map((piece) => {
    if (whole) {
      if (!WHOLE.test(piece)) {
        throw new ToolError(
          NUMBER.test(piece)
            ? `\u{201c}${piece}\u{201d} is not a whole number.`
            : `\u{201c}${piece}\u{201d} is not a number.`,
        )
      }
      return BigInt(piece)
    }
    const value = NUMBER.test(piece) ? Number(piece) : NaN
    if (!Number.isFinite(value)) throw new ToolError(`\u{201c}${piece}\u{201d} is not a number.`)
    return value
  })
}

/** A whole number as the page shows it: a number while it is exact as one, its digits beyond that. */
export const shown = (big) =>
  big >= -BigInt(Number.MAX_SAFE_INTEGER) && big <= BigInt(Number.MAX_SAFE_INTEGER)
    ? Number(big)
    : String(big)
