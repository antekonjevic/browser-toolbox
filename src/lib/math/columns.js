// Spreadsheet columns: A, B … Z, AA, AB … as numbers and back. It is counting
// in base 26 without a zero: after Z comes AA, not BA.
import { ToolError } from '#toolkit/tool-error.js'

/** The switch both column tools have. */
export const ZERO_FIELD = {
  id: 'zero',
  type: 'switch',
  label: 'Count from 0, as programs do',
  default: false,
}

const MOST_LETTERS = 10

/** The number of a column from its letters: A is 1, Z is 26, AA is 27. A $ in front is allowed. */
export function columnNumber(text) {
  const letters = text.trim().replace(/^\$/, '').toUpperCase()
  if (!/^[A-Z]+$/.test(letters)) {
    const cell = /^\$?([A-Za-z]+)\$?(\d+)$/.exec(text.trim())
    throw new ToolError(
      cell
        ? `“${text.trim()}” is a cell. Leave out the row, ${cell[2]}, to get the number of column ${cell[1].toUpperCase()}.`
        : `“${text.trim()}” is not a column: a column is written in letters, such as A, Z or AB.`,
    )
  }
  if (letters.length > MOST_LETTERS) {
    throw new ToolError(`A column of ${letters.length} letters is beyond any sheet.`)
  }
  let number = 0
  for (const letter of letters) number = number * 26 + (letter.charCodeAt(0) - 64)
  return number
}

/** The letters of a column from its number: 1 is A, 26 is Z, 27 is AA. */
export function columnLetters(number) {
  if (!Number.isSafeInteger(number) || number < 1) {
    throw new ToolError('A column number is a whole number of 1 or more.')
  }
  let letters = ''
  for (let rest = number; rest > 0; rest = Math.floor((rest - 1) / 26)) {
    letters = String.fromCharCode(65 + ((rest - 1) % 26)) + letters
  }
  return letters
}
