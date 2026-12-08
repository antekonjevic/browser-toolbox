// Reading .env files the way the dotenv family does: KEY=value lines,
// optional "export ", # comments, and single-, double- or back-quoted values
// that may span lines. Double quotes also understand \n, \r, \t, \" and \\.
import { ToolError } from '#toolkit/tool-error.js'

const NAME = /^[A-Za-z_][A-Za-z0-9_]*$/
// dotenv also accepts dots and dashes, which shells do not.
const LOOSE_NAME = /^[A-Za-z_][A-Za-z0-9_.-]*$/
const ESCAPES = { n: '\n', r: '\r', t: '\t', '"': '"', '\\': '\\' }

/**
 * Returns { entries, errors, warnings }. Entries are { key, value, line };
 * errors and warnings are { line, message }. A key set twice keeps both
 * entries, in order, as dotenv uses the first and shells the last.
 */
export function parseEnv(text) {
  const lines = text.replace(/^\uFEFF/, '').split(/\r\n|\r|\n/)
  const entries = []
  const errors = []
  const warnings = []
  const error = (line, message) => errors.push({ line, message })
  const warn = (line, message) => warnings.push({ line, message })

  for (let i = 0; i < lines.length; i++) {
    const number = i + 1
    const raw = lines[i]
    const trimmed = raw.trim()
    if (trimmed === '' || trimmed.startsWith('#')) continue
    const body = trimmed.replace(/^export\s+/, '')
    const equals = body.indexOf('=')
    if (equals === -1) {
      error(number, 'there is no = between a name and a value.')
      continue
    }
    const key = body.slice(0, equals).trim()
    if (key === '') {
      error(number, 'the name before = is missing.')
      continue
    }
    if (!LOOSE_NAME.test(key)) {
      error(
        number,
        `"${key}" is not a valid name. Use letters, digits and _, not starting with a digit.`,
      )
      continue
    }
    if (!NAME.test(key)) {
      warn(number, `"${key}" contains . or -, which shells cannot use in variable names.`)
    }
    if (/\s=/.test(body.slice(0, equals + 1)) || /^=\s/.test(body.slice(equals))) {
      warn(number, 'there are spaces around =, which shells do not allow.')
    }

    let rest = body.slice(equals + 1).trimStart()
    const quote = rest[0]
    if (quote === '"' || quote === "'" || quote === '`') {
      // Find the closing quote, reading on through the following lines.
      let content = rest.slice(1)
      let end = closing(content, quote)
      const start = number
      while (end === -1 && i + 1 < lines.length) {
        i++
        content += `\n${lines[i]}`
        end = closing(content, quote)
      }
      if (end === -1) {
        error(start, `the value's ${quote} is never closed.`)
        continue
      }
      const after = content.slice(end + 1).trim()
      if (after !== '' && !after.startsWith('#')) {
        error(i + 1, `there is text after the closing ${quote}.`)
        continue
      }
      let value = content.slice(0, end)
      if (quote === '"') value = value.replace(/\\([nrt"\\])/g, (_, char) => ESCAPES[char])
      entries.push({ key, value, line: start })
      continue
    }
    // Unquoted: an inline comment starts at " #"; the value is trimmed.
    const comment = rest.search(/\s#/)
    if (comment !== -1) rest = rest.slice(0, comment)
    const value = rest.trim()
    if (value.includes('#')) {
      warn(
        number,
        'the value contains #. Some loaders read it as a comment; quote the value to be safe.',
      )
    }
    if (/\s/.test(value)) {
      warn(number, 'the value contains spaces. Quote it so shells read it as one value.')
    }
    entries.push({ key, value, line: number })
  }

  const seen = new Map()
  for (const entry of entries) {
    if (seen.has(entry.key)) {
      warn(entry.line, `${entry.key} is already set on line ${seen.get(entry.key)}.`)
    } else seen.set(entry.key, entry.line)
  }
  warnings.sort((a, b) => a.line - b.line)
  return { entries, errors, warnings }
}

/** Index of the unescaped closing quote, or -1. Only " and ` values use \ escapes. */
function closing(text, quote) {
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '\\' && quote !== "'") i++
    else if (text[i] === quote) return i
  }
  return -1
}

const MAX_LISTED = 20

const listing = (items, label = 'Line') => {
  const shown = items
    .slice(0, MAX_LISTED)
    .map(({ line, message }) => `${label} ${line}: ${message}`)
  if (items.length > MAX_LISTED) shown.push(`…and ${items.length - MAX_LISTED} more.`)
  return shown
}

/** A report for the .env validator; throws a ToolError listing every error. */
export function validateEnv(text) {
  if (text.trim() === '') throw new ToolError('There is no .env file to read.')
  const { entries, errors, warnings } = parseEnv(text)
  if (errors.length > 0) throw new ToolError(listing(errors).join('\n'))
  const keys = new Set(entries.map((entry) => entry.key)).size
  const empty = entries.filter((entry) => entry.value === '').map((entry) => entry.key)
  const report = [
    'Valid .env file.',
    '',
    `Variables: ${keys}`,
    `Empty values: ${empty.length === 0 ? 'none' : empty.join(', ')}`,
  ]
  if (warnings.length > 0) report.push('', ...listing(warnings, 'Warning, line'))
  return report.join('\n')
}
