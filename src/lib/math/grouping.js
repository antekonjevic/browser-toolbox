// Commas in a number that somebody typed.

// Thousands in threes (1,234,567), or the Indian way (12,34,567).
const GROUPS = /^(\d{1,3}(,\d{3})+|\d{1,2}(,\d{2})+,\d{3})$/
// A run of digits, points and commas with a comma in it, and a digit and a gap before it if there is one.
const RUNS = /(\d[\s_'\u{2019}]+)?([\d.,]*,[\d.,]*)/gu

/**
 * Whether every comma stands between thousands, so that the commas can be
 * left out. "12,50" does not pass: it may be meant as twelve and a half, as
 * much of the world writes it, and reading it as 1250 would be a silent error.
 */
export function commasFit(text) {
  for (const [, gap, run] of text.matchAll(RUNS)) {
    const [whole, ...decimals] = run.split('.')
    if (gap || decimals.length > 1 || decimals.join('').includes(',') || !GROUPS.test(whole)) {
      return false
    }
  }
  return true
}

/** What to tell somebody whose commas do not fit. */
export const COMMA_RULE =
  'A comma can only separate thousands (1,234,567). Write decimals with a point, such as 12.5.'
