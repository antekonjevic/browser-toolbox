import { parse, print } from 'graphql/language'
import { stripIgnoredCharacters } from 'graphql/utilities'
import { ToolError } from '#toolkit/tool-error.js'

// Parse a GraphQL document (queries, fragments or schema definitions) with the
// reference parser, turning its syntax errors into "Line L, column C: …".
export function parseGraphql(text) {
  if (text.trim() === '') throw new ToolError('There is no GraphQL to read.')
  try {
    return parse(text, { noLocation: true })
  } catch (error) {
    const [{ line, column }] = error.locations
    const message = error.message.replace(/^Syntax Error: /, '')
    throw new ToolError(`Line ${line}, column ${column}: ${message}`)
  }
}

// The printer and the minifier both drop "#" comments: GraphQL treats them as
// ignored characters, like whitespace and commas.
export const formatGraphql = (text) => print(parseGraphql(text))

export function minifyGraphql(text) {
  parseGraphql(text)
  return stripIgnoredCharacters(text)
}
