// Reading and writing YAML for the format converters (see data-formats.js).
import { parseDocument, stringify as stringifyYaml } from 'yaml'
import { ToolError } from '#toolkit/tool-error.js'

/** YAML 1.2 (one document). Errors give the line and column. */
export function readYaml(text) {
  if (text.trim() === '') throw new ToolError('There is no YAML to read.')
  const document = parseDocument(text)
  const [error] = document.errors
  if (error) {
    // The library reads nesting by calling itself, and reports the engine's
    // own words when that goes too deep.
    if (error.message.startsWith('Maximum call stack')) {
      throw new ToolError('The YAML is nested too deeply to read.')
    }
    const message = error.message.replace(/ at line \d+, column \d+:[\s\S]*$/, '')
    const [{ line, col }] = error.linePos
    throw new ToolError(`Line ${line}, column ${col}: ${message}.`)
  }
  return document.toJS({ maxAliasCount: 100 })
}

/** YAML text; long strings are never folded. */
export const writeYaml = (value) => stringifyYaml(value, { lineWidth: 0 }).replace(/\n$/, '')
