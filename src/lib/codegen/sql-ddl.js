// Reads SQL table definitions (CREATE TABLE, CREATE TYPE … AS ENUM, CREATE
// INDEX, ALTER TABLE … ADD CONSTRAINT) in the PostgreSQL, MySQL and SQLite
// dialects, for the schema converters. Other statements are skipped.
import { lineColumn } from '#lib/data/json.js'
import { ToolError } from '#toolkit/tool-error.js'

export const DATABASE_FIELD = {
  id: 'database',
  type: 'select',
  label: 'Database',
  default: 'postgresql',
  data: [
    { value: 'postgresql', label: 'PostgreSQL' },
    { value: 'mysql', label: 'MySQL' },
    { value: 'sqlite', label: 'SQLite' },
  ],
}

function fail(text, offset, message) {
  const { line, column } = lineColumn(text, offset)
  throw new ToolError(`Line ${line}, column ${column}: ${message}`)
}

const QUOTES = { '"': '"', '`': '`', '[': ']' }

/**
 * Tokens: { type: 'word' | 'name' | 'string' | 'number' | 'symbol', value, start }.
 * A word is a bare keyword or identifier; a name is a quoted identifier.
 */
export function tokenizeSql(text) {
  const tokens = []
  let pos = 0
  while (pos < text.length) {
    const start = pos
    const char = text[pos]
    if (/\s/.test(char)) pos++
    else if (text.startsWith('--', pos) || char === '#') {
      const end = text.indexOf('\n', pos)
      pos = end === -1 ? text.length : end
    } else if (text.startsWith('/*', pos)) {
      const end = text.indexOf('*/', pos + 2)
      if (end === -1) fail(text, start, 'this comment is never closed with */.')
      pos = end + 2
    } else if (char === "'") {
      let value = ''
      pos++
      for (;;) {
        if (pos >= text.length) fail(text, start, "this string is never closed with '.")
        if (text[pos] === "'" && text[pos + 1] === "'") {
          value += "'"
          pos += 2
        } else if (text[pos] === '\\' && pos + 1 < text.length) {
          value += text[pos + 1]
          pos += 2
        } else if (text[pos] === "'") break
        else value += text[pos++]
      }
      pos++
      tokens.push({ type: 'string', value, start })
    } else if (char in QUOTES && (char !== '[' || /^\[(?!\d+\])[^\][]+\]/.test(text.slice(pos)))) {
      // [name] is a quoted name in SQL Server style; [] and [3] belong to an array type.
      const close = QUOTES[char]
      const end = text.indexOf(close, pos + 1)
      if (end === -1) fail(text, start, `this name is never closed with ${close}.`)
      tokens.push({ type: 'name', value: text.slice(pos + 1, end), start })
      pos = end + 1
    } else if (/[0-9]/.test(char) || (char === '.' && /[0-9]/.test(text[pos + 1] ?? ''))) {
      pos = start + /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(text.slice(pos))[0].length
      tokens.push({ type: 'number', value: text.slice(start, pos), start })
    } else if (/[A-Za-z_]/.test(char)) {
      while (pos < text.length && /[A-Za-z0-9_$]/.test(text[pos])) pos++
      tokens.push({ type: 'word', value: text.slice(start, pos), start })
    } else {
      pos += text.startsWith('::', pos) ? 2 : 1
      tokens.push({ type: 'symbol', value: text.slice(start, pos), start })
    }
  }
  return tokens
}

const upper = (token) => (token?.type === 'word' ? token.value.toUpperCase() : '')
const is = (token, ...words) => words.includes(upper(token))
const isSymbol = (token, value) => token?.type === 'symbol' && token.value === value
const isName = (token) => token?.type === 'word' || token?.type === 'name'

/** Tokens as SQL text again, for defaults and types that are passed through. */
function sqlText(tokens) {
  let out = ''
  tokens.forEach((token, i) => {
    const previous = tokens[i - 1]
    const tight =
      i === 0 ||
      [')', ',', '.', '::', '('].includes(token.type === 'symbol' ? token.value : '') ||
      ['(', '.', '::'].includes(previous.type === 'symbol' ? previous.value : '')
    out += tight ? '' : ' '
    out += token.type === 'string' ? `'${token.value.replace(/'/g, "''")}'` : token.value
  })
  return out
}

// Words that end a column's type or a default value.
const COLUMN_KEYWORDS = new Set([
  'NOT',
  'NULL',
  'DEFAULT',
  'PRIMARY',
  'UNIQUE',
  'REFERENCES',
  'CHECK',
  'CONSTRAINT',
  'AUTO_INCREMENT',
  'AUTOINCREMENT',
  'GENERATED',
  'COLLATE',
  'COMMENT',
  'ON',
  'CHARACTER',
  'CHARSET',
  'AS',
])
const TABLE_CONSTRAINTS = new Set([
  'CONSTRAINT',
  'PRIMARY',
  'UNIQUE',
  'FOREIGN',
  'CHECK',
  'KEY',
  'INDEX',
  'FULLTEXT',
  'SPATIAL',
  'EXCLUDE',
  'LIKE',
])
const ACTIONS = { CASCADE: 'cascade', RESTRICT: 'restrict' }

/** A cursor over one statement's tokens. */
class Reader {
  constructor(text, tokens) {
    this.text = text
    this.tokens = tokens
    this.pos = 0
  }

  peek(offset = 0) {
    return this.tokens[this.pos + offset]
  }

  next() {
    return this.tokens[this.pos++]
  }

  done() {
    return this.pos >= this.tokens.length
  }

  /** Skips the words if they are next, in this order. */
  skip(...words) {
    const matches = words.every((word, i) => is(this.peek(i), word))
    if (matches) this.pos += words.length
    return matches
  }

  fail(message) {
    const token = this.peek() ?? this.tokens.at(-1)
    fail(this.text, token.start, message)
  }

  /** A table, type or index name; "schema.name" gives the last part. */
  name(what) {
    if (!isName(this.peek())) this.fail(`a ${what} name is expected here.`)
    let token = this.next()
    while (isSymbol(this.peek(), '.') && isName(this.peek(1))) {
      this.pos++
      token = this.next()
    }
    return token.value
  }

  /** The tokens inside the parentheses that open here, without the parentheses. */
  group() {
    const open = this.next()
    const start = this.pos
    let depth = 1
    while (!this.done()) {
      const token = this.next()
      if (isSymbol(token, '(')) depth++
      if (isSymbol(token, ')') && --depth === 0) return this.tokens.slice(start, this.pos - 1)
    }
    return fail(this.text, open.start, 'this ( is never closed with ).')
  }
}

/** Splits tokens at the commas that are not inside parentheses. */
function splitCommas(tokens) {
  const out = [[]]
  let depth = 0
  for (const token of tokens) {
    if (isSymbol(token, '(')) depth++
    if (isSymbol(token, ')')) depth--
    if (isSymbol(token, ',') && depth === 0) out.push([])
    else out.at(-1).push(token)
  }
  return out.filter((part) => part.length > 0)
}

/** The column names in "(a, b(10) DESC)": the first name of each part. */
// An expression such as lower(email) gives '', which matches no column;
// email(10), a MySQL prefix length, is the column.
const columnList = (tokens) =>
  splitCommas(tokens).map((part) => {
    const call = isSymbol(part[1], '(') && part[2]?.type !== 'number'
    return isName(part[0]) && !call ? part[0].value : ''
  })

/** ON DELETE and ON UPDATE actions after a REFERENCES clause. */
function referenceActions(reader) {
  const actions = {}
  for (;;) {
    if (is(reader.peek(), 'ON') && is(reader.peek(1), 'DELETE', 'UPDATE')) {
      const event = upper(reader.peek(1)) === 'DELETE' ? 'onDelete' : 'onUpdate'
      reader.pos += 2
      if (reader.skip('SET', 'NULL')) actions[event] = 'set null'
      else if (reader.skip('SET', 'DEFAULT')) actions[event] = 'set default'
      else if (reader.skip('NO', 'ACTION')) actions[event] = 'no action'
      else actions[event] = ACTIONS[upper(reader.next())]
    } else if (reader.skip('MATCH')) reader.pos++
    else if (reader.skip('NOT', 'DEFERRABLE') || reader.skip('DEFERRABLE')) continue
    else if (reader.skip('INITIALLY')) reader.pos++
    else return actions
  }
}

function reference(reader, columns) {
  const table = reader.name('table')
  const refColumns = isSymbol(reader.peek(), '(') ? columnList(reader.group()) : []
  return { columns, table, refColumns, ...referenceActions(reader) }
}

/** A default as { kind: 'string' | 'number' | 'boolean' | 'null' | 'now' | 'expression', value, sql }. */
function readDefault(reader) {
  const start = reader.pos
  if (isSymbol(reader.peek(), '(')) reader.group()
  else {
    let depth = 0
    while (!reader.done()) {
      const token = reader.peek()
      if (isSymbol(token, '(')) depth++
      if (isSymbol(token, ')')) depth--
      if (depth === 0 && reader.pos > start && COLUMN_KEYWORDS.has(upper(token))) break
      reader.pos++
    }
  }
  let tokens = reader.tokens.slice(start, reader.pos)
  const sql = sqlText(tokens)
  // 'draft'::text and ('draft') are the plain value.
  const cast = tokens.findIndex((token) => isSymbol(token, '::'))
  if (cast > 0) tokens = tokens.slice(0, cast)
  while (tokens.length > 2 && isSymbol(tokens[0], '(') && isSymbol(tokens.at(-1), ')')) {
    tokens = tokens.slice(1, -1)
  }
  const [first] = tokens
  const negative = tokens.length === 2 && isSymbol(first, '-') && tokens[1].type === 'number'
  if (tokens.length === 1 && first.type === 'string')
    return { kind: 'string', value: first.value, sql }
  if ((tokens.length === 1 && first.type === 'number') || negative) {
    // Kept as text: a bigint default can be larger than a JavaScript number holds exactly.
    return { kind: 'number', value: sqlText(tokens).replace(' ', ''), sql }
  }
  if (tokens.length === 1 && is(first, 'TRUE', 'FALSE')) {
    return { kind: 'boolean', value: upper(first) === 'TRUE', sql }
  }
  if (tokens.length === 1 && is(first, 'NULL')) return { kind: 'null', value: null, sql }
  if (is(first, 'NOW', 'CURRENT_TIMESTAMP', 'LOCALTIMESTAMP') && tokens.length <= 4) {
    return { kind: 'now', value: null, sql }
  }
  return { kind: 'expression', value: null, sql }
}

const SERIAL = {
  serial: 'integer',
  serial4: 'integer',
  bigserial: 'bigint',
  serial8: 'bigint',
  smallserial: 'smallint',
  serial2: 'smallint',
}

/** A column type: { name, args, values, unsigned, array }. The name is in lower case. */
function readType(reader) {
  const words = []
  const args = []
  const values = []
  let unsigned = false
  let array = 0
  while (!reader.done()) {
    const token = reader.peek()
    if (isSymbol(token, '(') && words.length > 0) {
      for (const part of splitCommas(reader.group())) {
        if (part[0].type === 'string') values.push(part[0].value)
        else args.push(sqlText(part))
      }
    } else if (isSymbol(token, '[')) {
      // text[] or integer[3]
      reader.pos++
      while (!reader.done() && !isSymbol(reader.next(), ']'));
      array++
    } else if (is(token, 'UNSIGNED')) {
      unsigned = true
      reader.pos++
    } else if (is(token, 'ZEROFILL', 'SIGNED')) reader.pos++
    else if (is(token, 'ARRAY')) {
      array++
      reader.pos++
    } else if (token.type === 'name' && words.length === 0) {
      // A quoted type name, such as a user-defined enum.
      words.push(reader.next().value)
    } else if (token.type === 'word') {
      // "character varying" starts with a word that also starts CHARACTER SET.
      const characterType = is(token, 'CHARACTER') && words.length === 0
      if (COLUMN_KEYWORDS.has(upper(token)) && !characterType) break
      words.push(reader.next().value.toLowerCase())
    } else break
  }
  const name = words.join(' ')
  return { name: SERIAL[name] ?? name, args, values, unsigned, array, serial: name in SERIAL }
}

function readColumn(text, tokens, table) {
  const reader = new Reader(text, tokens)
  const column = {
    name: reader.next().value,
    type: null,
    notNull: false,
    primary: false,
    unique: false,
    autoIncrement: false,
    default: null,
    onUpdateNow: false,
    comment: null,
  }
  column.type = readType(reader)
  if (column.type.serial) {
    column.autoIncrement = true
    column.notNull = true
  }
  while (!reader.done()) {
    if (reader.skip('NOT', 'NULL')) column.notNull = true
    else if (reader.skip('NULL')) column.notNull = false
    else if (reader.skip('DEFAULT')) {
      if (reader.done()) reader.fail('a value is expected after DEFAULT.')
      column.default = readDefault(reader)
    } else if (reader.skip('PRIMARY', 'KEY')) {
      column.primary = true
      column.notNull = true
      reader.skip('ASC') || reader.skip('DESC')
    } else if (reader.skip('UNIQUE')) {
      column.unique = true
      reader.skip('KEY')
    } else if (reader.skip('AUTO_INCREMENT') || reader.skip('AUTOINCREMENT')) {
      column.autoIncrement = true
    } else if (reader.skip('GENERATED')) {
      const always = reader.skip('ALWAYS')
      if (!always) reader.skip('BY', 'DEFAULT')
      reader.skip('AS')
      if (reader.skip('IDENTITY')) {
        column.autoIncrement = true
        column.identity = always ? 'always' : 'byDefault'
        column.notNull = true
        if (isSymbol(reader.peek(), '(')) reader.group()
      } else {
        // A computed column keeps its expression as SQL.
        if (isSymbol(reader.peek(), '(')) column.generated = sqlText(reader.group())
        reader.skip('STORED') || reader.skip('VIRTUAL')
      }
    } else if (reader.skip('REFERENCES')) {
      table.foreignKeys.push(reference(reader, [column.name]))
    } else if (reader.skip('ON', 'UPDATE')) {
      column.onUpdateNow = true
      reader.pos++
      if (isSymbol(reader.peek(), '(')) reader.group()
    } else if (reader.skip('COMMENT')) {
      const token = reader.next()
      if (token?.type === 'string') column.comment = token.value
    } else if (reader.skip('CHECK') || reader.skip('AS')) {
      if (isSymbol(reader.peek(), '(')) reader.group()
    } else if (reader.skip('CONSTRAINT') || reader.skip('COLLATE') || reader.skip('CHARSET')) {
      reader.pos++
    } else if (reader.skip('CHARACTER', 'SET')) reader.pos++
    else reader.pos++
  }
  return column
}

/** PRIMARY KEY, UNIQUE, FOREIGN KEY and index entries, in a table body or after ALTER TABLE … ADD. */
function readConstraint(text, tokens, table) {
  const reader = new Reader(text, tokens)
  let name = null
  if (
    reader.skip('CONSTRAINT') &&
    isName(reader.peek()) &&
    !TABLE_CONSTRAINTS.has(upper(reader.peek()))
  ) {
    name = reader.next().value
  }
  const columns = () => {
    // An optional index name may come before the column list.
    if (isName(reader.peek()) && !is(reader.peek(), 'USING')) name = reader.next().value
    if (reader.skip('USING')) reader.pos++
    if (!isSymbol(reader.peek(), '('))
      reader.fail('a list of columns in parentheses is expected here.')
    return columnList(reader.group())
  }
  if (reader.skip('PRIMARY', 'KEY')) table.primaryKey = columns()
  else if (reader.skip('UNIQUE')) {
    reader.skip('KEY') || reader.skip('INDEX')
    const list = columns()
    table.indexes.push({ name, columns: list, unique: true })
  } else if (reader.skip('FOREIGN', 'KEY')) {
    const from = columns()
    if (!reader.skip('REFERENCES'))
      reader.fail('REFERENCES is expected after the columns of a foreign key.')
    table.foreignKeys.push(reference(reader, from))
  } else if (reader.skip('KEY') || reader.skip('INDEX')) {
    const list = columns()
    table.indexes.push({ name, columns: list, unique: false })
  }
}

/**
 * Whether an entry of a table body is a constraint and not a column. A column
 * may be named like a keyword ("key text", "index integer"), so UNIQUE, KEY,
 * INDEX and CHECK count only in the forms a constraint takes.
 */
function isConstraint(item) {
  const [first, second, third, fourth] = item
  if (first.type !== 'word' || !TABLE_CONSTRAINTS.has(upper(first))) return false
  if (is(first, 'CONSTRAINT', 'PRIMARY', 'FOREIGN', 'FULLTEXT', 'SPATIAL', 'EXCLUDE')) return true
  if (is(first, 'LIKE')) return item.length === 2 || is(third, 'INCLUDING', 'EXCLUDING')
  if (isSymbol(second, '(') || (is(first, 'UNIQUE') && is(second, 'KEY', 'INDEX'))) return true
  // KEY name (columns): the list holds names, where a type's holds a number.
  return isName(second) && isSymbol(third, '(') && isName(fourth)
}

function readTable(text, reader, schema) {
  reader.skip('IF', 'NOT', 'EXISTS')
  const table = {
    name: reader.name('table'),
    columns: [],
    primaryKey: [],
    indexes: [],
    foreignKeys: [],
  }
  // CREATE TABLE … AS SELECT and LIKE have no column list to read.
  if (!isSymbol(reader.peek(), '(')) return
  for (const item of splitCommas(reader.group())) {
    const [first] = item
    const constraint = isConstraint(item)
    if (constraint) readConstraint(text, item, table)
    else if (isName(first)) table.columns.push(readColumn(text, item, table))
    else fail(text, first.start, 'a column name is expected here.')
  }
  if (table.columns.length === 0)
    fail(text, reader.tokens[0].start, `the table ${table.name} has no columns.`)
  schema.tables.push(table)
}

/**
 * Parses SQL into { tables, enums }:
 *   tables  [{ name, columns, primaryKey: [column], indexes: [{ name, columns, unique }],
 *              foreignKeys: [{ columns, table, refColumns, onDelete, onUpdate }] }]
 *   columns [{ name, type: { name, args, values, unsigned, array }, notNull, primary, unique,
 *              autoIncrement, default, onUpdateNow, comment }]
 *   enums   [{ name, values }]
 */
export function parseSql(text) {
  if (text.trim() === '') throw new ToolError('There is no SQL to read.')
  const tokens = tokenizeSql(text)
  const statements = [[]]
  for (const token of tokens) {
    if (isSymbol(token, ';')) statements.push([])
    else statements.at(-1).push(token)
  }
  const schema = { tables: [], enums: [] }
  const find = (name) =>
    schema.tables.find((table) => table.name.toLowerCase() === name.toLowerCase())
  for (const statement of statements) {
    const reader = new Reader(text, statement)
    if (reader.skip('CREATE')) {
      while (is(reader.peek(), 'TEMP', 'TEMPORARY', 'UNLOGGED', 'GLOBAL', 'LOCAL', 'OR', 'REPLACE'))
        reader.pos++
      const unique = reader.skip('UNIQUE')
      if (reader.skip('TABLE')) readTable(text, reader, schema)
      else if (reader.skip('TYPE')) {
        const name = reader.name('type')
        if (reader.skip('AS', 'ENUM') && isSymbol(reader.peek(), '(')) {
          const values = reader.group().filter((token) => token.type === 'string')
          schema.enums.push({ name, values: values.map((token) => token.value) })
        }
      } else if (reader.skip('INDEX')) {
        reader.skip('CONCURRENTLY')
        reader.skip('IF', 'NOT', 'EXISTS')
        const name = is(reader.peek(), 'ON') ? null : reader.name('index')
        if (!reader.skip('ON')) continue
        reader.skip('ONLY')
        const table = find(reader.name('table'))
        if (reader.skip('USING')) reader.pos++
        if (table && isSymbol(reader.peek(), '(')) {
          table.indexes.push({ name, columns: columnList(reader.group()), unique })
        }
      }
    } else if (reader.skip('ALTER', 'TABLE')) {
      reader.skip('ONLY')
      reader.skip('IF', 'EXISTS')
      const table = find(reader.name('table'))
      if (table && reader.skip('ADD')) readConstraint(text, statement.slice(reader.pos), table)
    }
  }
  if (schema.tables.length === 0) {
    throw new ToolError('No CREATE TABLE statement with a list of columns was found.')
  }
  for (const table of schema.tables) {
    for (const column of table.columns) {
      if (column.primary && table.primaryKey.length === 0) table.primaryKey = [column.name]
      if (column.unique) table.indexes.push({ name: null, columns: [column.name], unique: true })
    }
    // Keys and indexes name their columns as the table spells them. One on
    // anything else, an expression or a column that is not there, is set aside.
    table.skipped = []
    const key = spelled(table, table.primaryKey)
    if (!key) {
      table.skipped.push(
        `The primary key (${table.primaryKey.join(', ')}) is left out: those are not all columns of this table.`,
      )
    }
    table.primaryKey = key ?? []
    table.indexes = table.indexes.flatMap((index) => {
      const columns = spelled(table, index.columns)
      if (columns) return [{ ...index, columns }]
      const which = index.name ? `The index ${index.name}` : 'An index without a name'
      table.skipped.push(`${which} is left out: it is not on plain columns of this table.`)
      return []
    })
    // Columns of the primary key are never null.
    for (const name of table.primaryKey) {
      table.columns.find((column) => column.name === name).notNull = true
    }
  }
  // A foreign key with no column list points at the other table's primary key.
  for (const table of schema.tables) {
    table.foreignKeys = table.foreignKeys.flatMap((key) => {
      const parent = find(key.table)
      const columns = spelled(table, key.columns)
      const refColumns =
        parent && spelled(parent, key.refColumns.length ? key.refColumns : parent.primaryKey)
      if (columns && refColumns?.length === columns.length) {
        return [{ ...key, table: parent.name, columns, refColumns }]
      }
      table.skipped.push(
        `The foreign key (${key.columns.join(', ')}) to ${key.table} is left out: its columns are not all in this SQL.`,
      )
      return []
    })
  }
  return schema
}

const ALIASES = {
  postgresql: {
    int2: 'smallint',
    int: 'integer',
    int4: 'integer',
    int8: 'bigint',
    bool: 'boolean',
    'character varying': 'varchar',
    character: 'char',
    bpchar: 'char',
    decimal: 'numeric',
    float4: 'real',
    float: 'double precision',
    float8: 'double precision',
    'timestamp without time zone': 'timestamp',
    'timestamp with time zone': 'timestamptz',
    'time without time zone': 'time',
    'time with time zone': 'timetz',
  },
  mysql: {
    bool: 'boolean',
    integer: 'int',
    numeric: 'decimal',
    'double precision': 'double',
  },
  sqlite: {},
}

/** One name for each type a database knows by several: int4 is integer in PostgreSQL. */
export const typeName = (database, name) =>
  Object.hasOwn(ALIASES[database], name) ? ALIASES[database][name] : name

/** The names as the table spells them, or null when one is not a column. */
function spelled(table, list) {
  const names = list.map(
    (name) => table.columns.find((c) => c.name.toLowerCase() === name.toLowerCase())?.name,
  )
  return names.every(Boolean) ? names : null
}

const UNCHANGED = new Set(['series', 'species', 'news', 'data', 'media', 'status'])

/** The singular of a table name, for a model: users → user, categories → category. */
export function singularName(name) {
  const lower = name.toLowerCase()
  const last = lower.split(/[^a-z0-9]+/).at(-1)
  if (UNCHANGED.has(last) || /(ss|us|is)$/.test(lower)) return name
  if (/ies$/.test(lower)) return `${name.slice(0, -3)}y`
  if (/(s|x|z|ch|sh)es$/.test(lower)) return name.slice(0, -2)
  return /s$/.test(lower) ? name.slice(0, -1) : name
}
