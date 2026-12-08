// Reading and writing TOML for the format converters (see data-formats.js).
import { parse as parseToml, stringify as stringifyToml } from 'smol-toml'
import { isPlainObject, walk, where } from './data-formats.js'
import { ToolError } from '#toolkit/tool-error.js'

/** Plain objects, with TOML dates and times as their TOML text. */
function fromToml(value) {
  if (value instanceof Date) return value.toISOString()
  if (Array.isArray(value)) return value.map(fromToml)
  if (typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, fromToml(child)]))
  }
  return value
}

/** TOML 1.0. Errors give the line and column. */
export function readToml(text) {
  if (text.trim() === '') throw new ToolError('There is no TOML to read.')
  let parsed
  try {
    parsed = parseToml(text)
  } catch (error) {
    // smol-toml reports every problem as a TomlError with a line and column.
    const message = error.message.split('\n')[0].replace(/^Invalid TOML document: /, '')
    throw new ToolError(`Line ${error.line}, column ${error.column}: ${message}.`)
  }
  return fromToml(parsed)
}

/** TOML text. TOML needs a table at the top and has no null, so those are refused. */
export function writeToml(value) {
  if (!isPlainObject(value)) {
    const what = Array.isArray(value) ? 'a list' : value === null ? 'null' : `a ${typeof value}`
    throw new ToolError(
      `TOML needs a table (an object) at the top level, but this is ${what}. Put it under a key, such as {"items": …}.`,
    )
  }
  walk(value, (item, path) => {
    if (item === null) {
      throw new ToolError(
        `TOML has no null (${where(path)}). Remove it or use a string or a number instead.`,
      )
    }
  })
  return stringifyToml(value).replace(/^\n+|\n+$/g, '')
}
