// The comma rule for the readers that refuse a number outright. Kept apart from
// grouping.js, which the number field of every tool page loads and which
// therefore stays free of anything else.
import { COMMA_RULE, commasFit } from './grouping.js'
import { ToolError } from '#toolkit/tool-error.js'

/** Refuses a text whose commas are not thousands separators, and says which text. */
export function checkCommas(text) {
  if (!commasFit(text)) throw new ToolError(`\u{201c}${text.trim()}\u{201d}: ${COMMA_RULE}`)
}
