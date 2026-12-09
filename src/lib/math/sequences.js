// Number sequences, written the way people expect to read them.
import { ToolError } from '#toolkit/tool-error.js'

export const SEPARATOR_FIELD = {
  id: 'separator',
  type: 'select',
  label: 'Between terms',
  data: [
    { value: 'comma', label: 'Comma and space' },
    { value: 'line', label: 'New line' },
    { value: 'space', label: 'Space' },
  ],
  default: 'comma',
}

const SEPARATORS = { comma: ', ', line: '\n', space: ' ' }

/** Rounds away the noise of binary fractions: 0.1 + 0.2 is written as 0.3. */
const tidy = (value) => Number(value.toPrecision(12))

/** Joins the terms, or throws a ToolError when one is too large to write. */
function write(terms, separator) {
  const at = terms.findIndex((term) => !Number.isFinite(term))
  if (at !== -1) {
    throw new ToolError(`Term ${at + 1} is too large to show. Ask for fewer terms.`)
  }
  return terms.map((term) => String(tidy(term))).join(SEPARATORS[separator])
}

/** first, first + difference, first + 2 × difference, … */
export function arithmeticSequence({ first, difference, terms, separator }) {
  return write(
    Array.from({ length: terms }, (_, i) => first + i * difference),
    separator,
  )
}

/** first, first × ratio, first × ratio², … */
export function geometricSequence({ first, ratio, terms, separator }) {
  return write(
    Array.from({ length: terms }, (_, i) => first * ratio ** i),
    separator,
  )
}
