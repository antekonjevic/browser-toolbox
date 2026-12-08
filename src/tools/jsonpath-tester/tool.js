// Runs a JSONPath query (RFC 9535) with json-p3, which follows the standard
// and its compliance test suite.
import { JSONPathEnvironment, JSONPathError } from 'json-p3'
import { readJson } from '../../lib/json.js'
import { ToolError } from '../../lib/tool-error.js'

const environment = new JSONPathEnvironment({ strict: true })

/** Returns [{ path, value }]: each match with its normalized path. */
export function queryJson(query, text) {
  if (query.trim() === '') throw new ToolError('Enter a JSONPath query, starting with $.')
  let data
  try {
    data = readJson(text)
  } catch (error) {
    throw new ToolError(`JSON: ${error.message}`)
  }
  let nodes
  try {
    nodes = environment.query(query, data)
  } catch (error) {
    const where = error.span ? `column ${error.span.start + 1}: ` : ''
    // The library's own errors read well; anything else is a bug in it.
    const message = error instanceof JSONPathError ? error.message : 'this query could not be run.'
    throw new ToolError(`JSONPath ${where}${message}`)
  }
  return nodes.map((node) => ({ path: node.normalizedPath(), value: node.value }))
}

export const SAMPLE = {
  query: '$.store.book[?@.price < 10].title',
  json: JSON.stringify(
    {
      store: {
        book: [
          { title: 'Sayings of the Century', author: 'Nigel Rees', price: 8.95 },
          { title: 'Sword of Honour', author: 'Evelyn Waugh', price: 12.99 },
          { title: 'Moby Dick', author: 'Herman Melville', price: 8.99, isbn: '0-553-21311-3' },
        ],
        bicycle: { color: 'red', price: 19.95 },
      },
    },
    null,
    2,
  ),
}

/** A short reminder of the syntax, shown under the tool. */
export const SYNTAX = [
  ['$', 'the whole document'],
  ['$.store.book', 'a member by name'],
  ["$['odd key']", 'a member whose name needs quotes'],
  ['$.store.book[0]', 'an array item; [-1] is the last'],
  ['$.store.book[0:2]', 'a slice: items 0 and 1'],
  ['$.store.*', 'every member or item'],
  ['$..price', 'price at any depth'],
  ['$..book[?@.price < 10]', 'items that pass a test; also ==, !=, &&, ||, !'],
  ['$..book[?@.isbn]', 'items that have a member'],
  ['$..book[?match(@.author, "N.*")]', 'regular expressions: match() whole, search() part'],
  ['$[?length(@.title) > 10]', 'length(), count() and value() in tests'],
]
