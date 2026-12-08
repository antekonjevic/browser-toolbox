// CSV checks and column edits, built on the reader and writer in csv.js.
import { DELIMITERS, columnIndex, headerNames, parseCsv, writeCsv } from './csv.js'
import { ToolError } from '#toolkit/tool-error.js'

const MAX_LISTED = 10

function readRows(text, delimiter) {
  if (text.trim() === '') throw new ToolError('There is no CSV to read.')
  return parseCsv(text, { delimiter })
}

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`

/** Lists the first few items and counts the rest. */
function listed(items) {
  const shown = items.slice(0, MAX_LISTED).join(', ')
  return items.length > MAX_LISTED ? `${shown} and ${items.length - MAX_LISTED} more` : shown
}

/**
 * A report on a CSV file. Unreadable quoting and rows whose field count
 * differs from the first row are errors; header problems are warnings.
 */
export function validateCsv(text, { delimiter = 'auto', header = true } = {}) {
  const { rows, delimiter: used, lines } = readRows(text, delimiter)
  const width = rows[0].length
  const ragged = rows
    .map((row, i) => ({ row, line: lines[i] }))
    .filter(({ row }) => row.length !== width)
  if (ragged.length > 0) {
    const where = ragged.map(({ row, line }) => `line ${line} (${row.length})`)
    throw new ToolError(
      `The first row has ${plural(width, 'field')}, but ${plural(ragged.length, 'row')} ${
        ragged.length === 1 ? 'has' : 'have'
      } a different number: ${listed(where)}.`,
    )
  }
  const data = header ? rows.length - 1 : rows.length
  const report = [
    'Valid CSV.',
    '',
    `Delimiter: ${DELIMITERS[used]}`,
    `Rows: ${header ? `a header and ${plural(data, 'data row')}` : rows.length}`,
    `Columns: ${width}`,
  ]
  if (header) {
    const warnings = []
    const blank = rows[0].flatMap((name, i) => (name.trim() === '' ? [i + 1] : []))
    if (blank.length > 0) {
      warnings.push(
        `Warning: ${blank.length === 1 ? 'column' : 'columns'} ${listed(blank)} ${
          blank.length === 1 ? 'has' : 'have'
        } no header name.`,
      )
    }
    const columns = new Map()
    rows[0].forEach((name, i) => {
      if (name.trim() !== '') columns.set(name, [...(columns.get(name) ?? []), i + 1])
    })
    for (const [name, where] of columns) {
      if (where.length > 1) {
        warnings.push(
          `Warning: the header "${name}" is used ${where.length} times (columns ${listed(where)}).`,
        )
      }
    }
    if (warnings.length > 0) report.push('', ...warnings)
  }
  return report.join('\n')
}

/** Resolves a comma-separated list of column names or numbers. */
function columnList(text, names, width) {
  const refs = text.split(',').filter((ref) => ref.trim() !== '')
  return refs.map((ref) => columnIndex(ref, names, width))
}

/**
 * Finds rows that repeat an earlier row, comparing all columns or the ones
 * listed. `action` 'list' reports them; 'remove' returns the CSV without them.
 */
export function findDuplicates(
  text,
  { delimiter = 'auto', header = true, columns = '', ignoreCase = false, action = 'list' } = {},
) {
  const { rows, delimiter: used, lines } = readRows(text, delimiter)
  const width = Math.max(...rows.map((row) => row.length))
  const names = header ? headerNames(rows[0]) : null
  const picked = columnList(columns, names, width)
  const start = header ? 1 : 0
  const keyOf = (row) => {
    const values = picked.length > 0 ? picked.map((i) => row[i] ?? '') : row
    return JSON.stringify(ignoreCase ? values.map((value) => value.toLowerCase()) : values)
  }
  const groups = new Map()
  for (let i = start; i < rows.length; i++) {
    const key = keyOf(rows[i])
    groups.set(key, [...(groups.get(key) ?? []), i])
  }
  const repeated = [...groups.values()].filter((group) => group.length > 1)
  const extra = repeated.reduce((sum, group) => sum + group.length - 1, 0)

  if (action === 'remove') {
    const drop = new Set(repeated.flatMap((group) => group.slice(1)))
    return writeCsv(
      rows.filter((_, i) => !drop.has(i)),
      { delimiter: used },
    )
  }
  if (repeated.length === 0) return 'No duplicate rows.'
  return [
    `${plural(extra, 'duplicate row')} (${plural(repeated.length, 'group')}):`,
    '',
    ...repeated.map(
      (group) =>
        `Lines ${group.map((i) => lines[i]).join(', ')}: ${writeCsv([rows[group[0]]], { delimiter: used })}`,
    ),
  ].join('\n')
}

/**
 * Splits one column into several at each separator. The new columns take its
 * place, named name_1, name_2, …; rows with fewer parts get empty fields.
 */
export function splitColumn(
  text,
  { delimiter = 'auto', header = true, column = '', separator = ' ', limit = 0 } = {},
) {
  if (separator === '') throw new ToolError('Enter the separator to split at.')
  const { rows, delimiter: used } = readRows(text, delimiter)
  const width = Math.max(...rows.map((row) => row.length))
  const names = header ? headerNames(rows[0]) : null
  const index = columnIndex(column, names, width)
  const split = (value) => {
    const parts = value.split(separator)
    // With a limit, the last part keeps the rest: "a b c" in 2 is "a", "b c".
    return limit > 0 && parts.length > limit
      ? [...parts.slice(0, limit - 1), parts.slice(limit - 1).join(separator)]
      : parts
  }
  const body = header ? rows.slice(1) : rows
  const pieces = body.map((row) => split(row[index] ?? ''))
  const count = Math.max(1, ...pieces.map((parts) => parts.length))
  const fill = (parts) => [...parts, ...Array(count - parts.length).fill('')]
  const out = body.map((row, i) => [
    ...row.slice(0, index),
    ...fill(pieces[i]),
    ...row.slice(index + 1),
  ])
  if (header) {
    const head = rows[0]
    const base = names[index]
    out.unshift([
      ...head.slice(0, index),
      ...Array.from({ length: count }, (_, i) => `${base}_${i + 1}`),
      ...head.slice(index + 1),
    ])
  }
  return writeCsv(out, { delimiter: used })
}

/**
 * Joins columns into one, placed where the first of them was. Empty values
 * are skipped, so no doubled separators appear.
 */
export function mergeColumns(
  text,
  { delimiter = 'auto', header = true, columns = '', separator = ' ', name = '' } = {},
) {
  const { rows, delimiter: used } = readRows(text, delimiter)
  const width = Math.max(...rows.map((row) => row.length))
  const names = header ? headerNames(rows[0]) : null
  const picked = columnList(columns, names, width)
  if (picked.length < 2)
    throw new ToolError('Enter at least two columns to merge, separated by commas.')
  if (new Set(picked).size !== picked.length)
    throw new ToolError('Each column can be merged only once.')
  const first = Math.min(...picked)
  const merge = (row, value) => {
    const out = []
    row.forEach((cell, i) => {
      if (i === first) out.push(value)
      else if (!picked.includes(i)) out.push(cell)
    })
    // Short rows still get the merged field.
    if (first >= row.length) out.push(value)
    return out
  }
  const body = header ? rows.slice(1) : rows
  const out = body.map((row) =>
    merge(
      row,
      picked
        .map((i) => row[i] ?? '')
        .filter((value) => value !== '')
        .join(separator),
    ),
  )
  if (header) {
    out.unshift(merge(rows[0], name.trim() || picked.map((i) => names[i]).join('_')))
  }
  return writeCsv(out, { delimiter: used })
}
