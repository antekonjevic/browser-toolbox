// Reading and writing JSON, XML and CSV as plain JavaScript values, for the
// converters between formats; YAML and TOML are in yaml-format.js and
// toml-format.js, so only the converters that need those libraries load them.
// Errors name the line and column where the format allows, and say what
// cannot be converted rather than silently dropping it.
import { csvToValues, typedValue, valuesToRows, writeCsv } from './csv.js'
import { readJson } from './json.js'
import { ToolError } from '#toolkit/tool-error.js'
import { valueToXml, xmlToValue } from './xml.js'

export const TYPES_FIELD = {
  id: 'types',
  type: 'switch',
  label: 'Convert numbers and true/false',
  default: true,
}

export const isPlainObject = (value) =>
  typeof value === 'object' && value !== null && !Array.isArray(value) && !(value instanceof Date)

/** The path of a key for messages: a.b[2].c */
const join = (path, key) =>
  typeof key === 'number' ? `${path}[${key}]` : path === '' ? key : `${path}.${key}`

/** Calls `check(value, path)` for every value inside `value`. */
export function walk(value, check, path = '') {
  check(value, path)
  if (Array.isArray(value)) value.forEach((item, index) => walk(item, check, join(path, index)))
  else if (isPlainObject(value)) {
    for (const [key, child] of Object.entries(value)) walk(child, check, join(path, key))
  }
}

export const where = (path) => (path === '' ? 'at the top level' : `at “${path}”`)

// ---- JSON -------------------------------------------------------------------

export const readJsonValue = readJson

/** JSON text, two spaces a level. JSON has no infinity or NaN, so those are refused. */
export function writeJson(value) {
  walk(value, (item, path) => {
    if (typeof item === 'number' && !Number.isFinite(item)) {
      throw new ToolError(
        `JSON has no ${item} (${where(path)}). Change it to a number or a string first.`,
      )
    }
  })
  return JSON.stringify(value, null, 2)
}

// ---- XML --------------------------------------------------------------------

/** XML as { root: … }, with "@attributes" and "#text" (see xml.js). */
export const readXml = (text, { types = true } = {}) =>
  xmlToValue(text, types ? typedValue : undefined)

export const writeXml = (value) => valueToXml(value)

// ---- CSV --------------------------------------------------------------------

/** CSV as a list of records (or of rows without a header). */
export const readCsv = (text, options = {}) => csvToValues(text, options)

/**
 * The records a table is made of: a list as it is; an object holding just one
 * list or object, unwrapped (such as {"rows": […]} from TOML or
 * {"rows": {"row": […]}} from XML); any other object as a single record.
 */
export function tableOf(value) {
  if (Array.isArray(value)) return value
  if (isPlainObject(value)) {
    const children = Object.values(value)
    const [only] = children
    if (children.length === 1 && typeof only === 'object' && only !== null) return tableOf(only)
    return [value]
  }
  throw new ToolError(
    'Only tabular data converts to CSV: a list of records, or an object holding such a list.',
  )
}

export const writeCsvValue = (value, { delimiter = ',', header = true } = {}) =>
  writeCsv(valuesToRows(tableOf(value), { header }), { delimiter })
