// CSV (RFC 4180): quoted fields, "" for a quote, line breaks inside quotes,
// and CRLF, LF or CR line endings. Delimiters other than the comma are
// common, so it can detect comma, semicolon, tab or pipe.
import { ToolError } from '#toolkit/tool-error.js'

export const DELIMITERS = { ',': 'comma', ';': 'semicolon', '\t': 'tab', '|': 'pipe' }

export const DELIMITER_FIELD = {
  id: 'delimiter',
  type: 'select',
  label: 'Delimiter',
  default: 'auto',
  data: [
    { value: 'auto', label: 'Detect' },
    { value: ',', label: 'Comma (,)' },
    { value: ';', label: 'Semicolon (;)' },
    { value: '\t', label: 'Tab' },
    { value: '|', label: 'Pipe (|)' },
  ],
}

export const OUTPUT_DELIMITER_FIELD = {
  id: 'outputDelimiter',
  type: 'select',
  label: 'Output delimiter',
  default: ',',
  data: DELIMITER_FIELD.data.slice(1),
}

export const HEADER_FIELD = {
  id: 'header',
  type: 'switch',
  label: 'First row is a header',
  default: true,
}

/** The delimiter used most on the first line, outside quotes; comma if none is. */
export function detectDelimiter(text) {
  const counts = new Map(Object.keys(DELIMITERS).map((d) => [d, 0]))
  let quoted = false
  for (const char of text) {
    if (char === '"') quoted = !quoted
    else if (!quoted && (char === '\n' || char === '\r')) break
    else if (!quoted && counts.has(char)) counts.set(char, counts.get(char) + 1)
  }
  let best = ','
  for (const [delimiter, count] of counts) if (count > counts.get(best)) best = delimiter
  return best
}

/**
 * Reads CSV into rows of strings. Lines with nothing on them are skipped.
 * Returns { rows, delimiter, lines }: lines[i] is the line rows[i] starts on.
 */
export function parseCsv(text, { delimiter = 'auto' } = {}) {
  const used = delimiter === 'auto' ? detectDelimiter(text) : delimiter
  const rows = []
  const lines = []
  let row = []
  let field = ''
  let line = 1
  let rowLine = 1
  let pos = text.charCodeAt(0) === 0xfeff ? 1 : 0
  let rowHasContent = false

  const endField = () => {
    row.push(field)
    field = ''
  }
  const endRow = () => {
    endField()
    if (rowHasContent || row.length > 1) {
      rows.push(row)
      lines.push(rowLine)
    }
    row = []
    rowHasContent = false
  }

  while (pos < text.length) {
    const char = text[pos]
    if (char === '"' && field === '') {
      // A quote at the start of a field opens a quoted field; elsewhere it is an ordinary character.
      const start = line
      pos++
      for (;;) {
        if (pos >= text.length) {
          throw new ToolError(
            `Line ${start}: a quoted field is never closed. Each " must be closed, and a quote inside a field is written "".`,
          )
        }
        const inner = text[pos]
        if (inner === '"') {
          if (text[pos + 1] === '"') {
            field += '"'
            pos += 2
            continue
          }
          pos++
          break
        }
        if (inner === '\n' || (inner === '\r' && text[pos + 1] !== '\n')) line++
        field += inner
        pos++
      }
      rowHasContent = true
      const next = text[pos]
      if (next !== undefined && next !== used && next !== '\n' && next !== '\r') {
        throw new ToolError(
          `Line ${line}: there is text after a closing quote. A quote inside a field is written "".`,
        )
      }
      continue
    }
    if (char === used) {
      endField()
      rowHasContent = true
      pos++
    } else if (char === '\n' || char === '\r') {
      endRow()
      line++
      rowLine = line
      pos += char === '\r' && text[pos + 1] === '\n' ? 2 : 1
    } else {
      field += char
      rowHasContent = true
      pos++
    }
  }
  endRow()
  return { rows, delimiter: used, lines }
}

/** Writes rows as CSV, quoting fields that contain the delimiter, a quote or a line break. */
export function writeCsv(rows, { delimiter = ',' } = {}) {
  const needsQuotes = (value) =>
    value.includes(delimiter) || value.includes('"') || value.includes('\n') || value.includes('\r')
  return rows
    .map((row) =>
      row
        .map((value) => (needsQuotes(value) ? `"${value.replace(/"/g, '""')}"` : value))
        .join(delimiter),
    )
    .join('\n')
}

/** Checks that every row has as many fields as the first; returns the column count. */
export function checkWidths(rows) {
  const width = rows[0]?.length ?? 0
  rows.forEach((row, index) => {
    if (row.length !== width) {
      throw new ToolError(
        `Row ${index + 1} has ${row.length} fields, but the first row has ${width}.`,
      )
    }
  })
  return width
}

/** Header names made unique and non-empty: "", "a", "a" become "column1", "a", "a_2". */
export function headerNames(header) {
  const seen = new Map()
  return header.map((name, index) => {
    const base = name.trim() === '' ? `column${index + 1}` : name
    const count = (seen.get(base) ?? 0) + 1
    seen.set(base, count)
    return count === 1 ? base : `${base}_${count}`
  })
}

const NUMBER = /^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?$/

/** A field as a typed value: numbers, true and false, and empty as null. */
export function typedValue(text) {
  if (text === '') return null
  if (text === 'true' || text === 'false') return text === 'true'
  if (NUMBER.test(text) && Number.isFinite(Number(text))) return Number(text)
  return text
}

/**
 * CSV text as JavaScript values: an array of objects when the first row is
 * a header, else an array of arrays. `types` converts numbers and booleans.
 */
export function csvToValues(text, { delimiter = 'auto', header = true, types = false } = {}) {
  const { rows } = parseCsv(text, { delimiter })
  if (rows.length === 0) throw new ToolError('There is no CSV to read.')
  checkWidths(rows)
  const convert = types ? typedValue : (value) => value
  if (!header) return rows.map((row) => row.map(convert))
  const names = headerNames(rows[0])
  return rows
    .slice(1)
    .map((row) => Object.fromEntries(row.map((value, i) => [names[i], convert(value)])))
}

const isPlainObject = (value) =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** A cell's text: nested objects become dotted columns before this; arrays stay JSON. */
const cellText = (value) =>
  value === null || value === undefined
    ? ''
    : typeof value === 'object'
      ? JSON.stringify(value)
      : String(value)

/** Nested objects as dotted keys: {"a": {"b": 1}} → {"a.b": 1}. Arrays stay whole. */
function flattenObject(object, prefix = '', into = {}) {
  for (const [key, value] of Object.entries(object)) {
    const path = prefix + key
    if (isPlainObject(value) && Object.keys(value).length > 0)
      flattenObject(value, `${path}.`, into)
    else into[path] = value
  }
  return into
}

/**
 * Rows for CSV from an array of objects (columns are every key, nested
 * objects as dotted keys) or an array of arrays.
 */
export function valuesToRows(value, { header = true } = {}) {
  if (!Array.isArray(value) || value.length === 0) {
    throw new ToolError('CSV needs a list of rows: an array of objects, or an array of arrays.')
  }
  if (value.every(Array.isArray)) return value.map((row) => row.map(cellText))
  if (!value.every(isPlainObject)) {
    throw new ToolError('CSV needs every row to be the same kind: all objects, or all arrays.')
  }
  const records = value.map((record) => flattenObject(record))
  const columns = [...new Set(records.flatMap(Object.keys))]
  const body = records.map((record) => columns.map((column) => cellText(record[column])))
  return header ? [columns, ...body] : body
}

/**
 * The index of the column a person named: a header name (exact, then
 * ignoring case) or a 1-based column number.
 */
export function columnIndex(ref, names, width) {
  const wanted = ref.trim()
  if (wanted === '') throw new ToolError('Enter a column name or number.')
  let index = names ? names.indexOf(wanted) : -1
  if (index === -1 && names) {
    index = names.findIndex((name) => name.toLowerCase() === wanted.toLowerCase())
  }
  if (index === -1 && /^\d+$/.test(wanted) && Number(wanted) >= 1 && Number(wanted) <= width) {
    index = Number(wanted) - 1
  }
  if (index === -1) {
    throw new ToolError(
      names
        ? `There is no column "${wanted}". The columns are: ${names.join(', ')}.`
        : `There is no column ${wanted}. Enter a number from 1 to ${width}.`,
    )
  }
  return index
}
