// INSERT statements (and a matching CREATE TABLE) from rows of values, in the
// dialects of the common databases.
import { ToolError } from '#toolkit/tool-error.js'

export const SQL_DATABASE_FIELD = {
  id: 'database',
  type: 'select',
  label: 'Database',
  default: 'postgresql',
  data: [
    { value: 'postgresql', label: 'PostgreSQL' },
    { value: 'mysql', label: 'MySQL or MariaDB' },
    { value: 'sqlite', label: 'SQLite' },
    { value: 'sqlserver', label: 'SQL Server' },
  ],
}

export const SQL_TABLE_FIELD = {
  id: 'table',
  type: 'text',
  label: 'Table name',
  default: 'my_table',
}
export const PER_ROW_FIELD = {
  id: 'perRow',
  type: 'switch',
  label: 'One statement per row',
  default: false,
}
export const CREATE_FIELD = {
  id: 'create',
  type: 'switch',
  label: 'Add CREATE TABLE',
  default: false,
}

// Words that cannot be a bare name in at least one of the databases.
const RESERVED = new Set(
  'add all alter and any as asc between by case check column constraint create cross current_date current_time current_timestamp current_user database default delete desc distinct drop else end exists false for foreign from full group having in index inner insert into is join key left like limit not null offset on or order outer primary range references right select set table then to true union unique update user using values when where with'.split(
    ' ',
  ),
)

const QUOTES = {
  postgresql: (name) => `"${name.replace(/"/g, '""')}"`,
  sqlite: (name) => `"${name.replace(/"/g, '""')}"`,
  mysql: (name) => `\`${name.replace(/`/g, '``')}\``,
  sqlserver: (name) => `[${name.replace(/\]/g, ']]')}]`,
}

/** A table or column name, quoted only when the database would misread it bare. */
export function sqlName(name, database) {
  const bare = /^[A-Za-z_][A-Za-z0-9_]*$/.test(name) && !RESERVED.has(name.toLowerCase())
  return bare ? name : QUOTES[database](name)
}

const NUMBER = /^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?$/

/**
 * A cell of text as a value: with `types`, a number stays a number (written
 * as it was, so no digit is lost), true and false are booleans, and an empty
 * cell or NULL is null. Otherwise every cell is text.
 */
export function cellValue(text, types) {
  if (!types) return text
  if (text === '' || /^null$/i.test(text)) return null
  if (/^(true|false)$/i.test(text)) return text.toLowerCase() === 'true'
  return NUMBER.test(text) ? { number: text } : text
}

const isNumber = (value) =>
  typeof value === 'number' || (typeof value === 'object' && 'number' in value)
const numberText = (value) => (typeof value === 'number' ? String(value) : value.number)

/** One value (null, a boolean, a number or text) as a SQL literal. */
export function sqlValue(value, database) {
  if (value === null || value === undefined) return 'NULL'
  if (typeof value === 'boolean') {
    const words = database === 'postgresql' || database === 'mysql'
    return words ? String(value).toUpperCase() : value ? '1' : '0'
  }
  if (isNumber(value)) return numberText(value)
  let text = value.replace(/'/g, "''")
  // MySQL reads a backslash as the start of an escape unless it is doubled.
  if (database === 'mysql') text = text.replace(/\\/g, '\\\\')
  // SQL Server needs the N for anything outside its code page.
  const prefix = database === 'sqlserver' && /[^\0-\u{7f}]/u.test(text) ? 'N' : ''
  return `${prefix}'${text}'`
}

const TYPES = {
  postgresql: {
    integer: 'INTEGER',
    big: 'BIGINT',
    decimal: 'NUMERIC',
    boolean: 'BOOLEAN',
    date: 'DATE',
    time: 'TIMESTAMP',
    text: () => 'TEXT',
  },
  mysql: {
    integer: 'INT',
    big: 'BIGINT',
    decimal: 'DOUBLE',
    boolean: 'BOOLEAN',
    date: 'DATE',
    time: 'DATETIME',
    text: (length) => (length > 255 ? 'TEXT' : 'VARCHAR(255)'),
  },
  sqlite: {
    integer: 'INTEGER',
    big: 'INTEGER',
    decimal: 'REAL',
    boolean: 'INTEGER',
    date: 'TEXT',
    time: 'TEXT',
    text: () => 'TEXT',
  },
  sqlserver: {
    integer: 'INT',
    big: 'BIGINT',
    decimal: 'FLOAT',
    boolean: 'BIT',
    date: 'DATE',
    time: 'DATETIME2',
    text: (length) => (length > 255 ? 'NVARCHAR(MAX)' : 'NVARCHAR(255)'),
  },
}

/** The column type that holds every value of a column: numbers, booleans, or text throughout. */
function columnType(values, database) {
  const types = TYPES[database]
  const present = values.filter((value) => value !== null && value !== undefined)
  const every = (test) => present.length > 0 && present.every(test)
  if (every((value) => typeof value === 'boolean')) return types.boolean
  if (every(isNumber)) {
    const texts = present.map(numberText)
    if (!texts.every((text) => /^-?\d+$/.test(text))) return types.decimal
    return texts.every((text) => Math.abs(Number(text)) < 2 ** 31) ? types.integer : types.big
  }
  if (every((value) => /^\d{4}-\d{2}-\d{2}$/.test(value))) return types.date
  if (every((value) => /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(value)))
    return types.time
  return types.text(Math.max(0, ...present.map((value) => value.length)))
}

// SQL Server takes at most 1,000 rows in one statement; the same size keeps any statement readable.
const BATCH = 1000

/**
 * INSERT statements for `rows` (arrays of values, one per column). `perRow`
 * writes a statement for every row; `create` puts a CREATE TABLE with guessed
 * column types first.
 */
export function insertSql(columns, rows, { table, database, perRow = false, create = false }) {
  const tableName = table.trim()
  if (tableName === '') throw new ToolError('Enter a table name.')
  if (rows.length === 0) throw new ToolError('There are no rows to insert.')
  const empty = columns.findIndex((column) => column.trim() === '')
  if (empty !== -1) throw new ToolError(`Column ${empty + 1} has no name.`)
  // schema.table: each part is a name of its own.
  const target = tableName
    .split('.')
    .map((part) => sqlName(part, database))
    .join('.')
  const names = columns.map((column) => sqlName(column, database))
  const head = `INSERT INTO ${target} (${names.join(', ')}) VALUES`
  // A column that mixes numbers or booleans with text is a column of text.
  const mixed = columns.map((_, i) => {
    const present = rows
      .map((row) => row[i])
      .filter((value) => value !== null && value !== undefined)
    return !present.every(isNumber) && !present.every((value) => typeof value === 'boolean')
  })
  const asText = (value) =>
    value === null || value === undefined || typeof value === 'string'
      ? value
      : isNumber(value)
        ? numberText(value)
        : JSON.stringify(value)
  const tuples = rows.map(
    (row) =>
      `(${columns.map((_, i) => sqlValue(mixed[i] ? asText(row[i]) : row[i], database)).join(', ')})`,
  )
  const statements = []
  if (create) {
    const lines = columns.map(
      (_, i) =>
        `  ${names[i]} ${columnType(
          rows.map((row) => (mixed[i] ? asText(row[i]) : row[i])),
          database,
        )}`,
    )
    statements.push(`CREATE TABLE ${target} (\n${lines.join(',\n')}\n);\n`)
  }
  if (perRow) statements.push(...tuples.map((tuple) => `${head} ${tuple};`))
  else {
    for (let i = 0; i < tuples.length; i += BATCH) {
      statements.push(`${head}\n  ${tuples.slice(i, i + BATCH).join(',\n  ')};`)
    }
  }
  return statements.join('\n')
}
