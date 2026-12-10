// Commas in a number that somebody typed.

// Thousands in threes (1,234,567), or the Indian way (12,34,567).
const GROUPS = /^(\d{1,3}(,\d{3})+|\d{1,2}(,\d{2})+,\d{3})$/
// A run of digits, points and commas. Each is read once, however long: a
// pattern that asks for a comma inside the run would try every start again.
const RUNS = /[\d.,]+/g
const GAP = /[\s_'\u{2019}]/u
const DIGIT = /\d/

/**
 * Whether every comma stands between thousands, so that the commas can be
 * left out. "12,50" does not pass: it may be meant as twelve and a half, as
 * much of the world writes it, and reading it as 1250 would be a silent error.
 */
export function commasFit(text) {
  // Where the last run with a comma ended: its digits are spoken for.
  let checked = 0
  for (const { 0: run, index } of text.matchAll(RUNS)) {
    if (!run.includes(',')) continue
    // A digit and a gap before the run ("1 234,5") make it part of a number
    // grouped another way.
    let before = index - 1
    while (before >= checked && GAP.test(text[before])) before--
    const gap = before < index - 1 && before >= checked && DIGIT.test(text[before])
    const [whole, ...decimals] = run.split('.')
    if (gap || decimals.length > 1 || decimals.join('').includes(',') || !GROUPS.test(whole)) {
      return false
    }
    checked = index + run.length
  }
  return true
}

/** What to tell somebody whose commas do not fit. */
export const COMMA_RULE =
  'A comma can only separate thousands (1,234,567). Write decimals with a point, such as 12.5.'
