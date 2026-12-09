// SQL table definitions as a Drizzle ORM schema in TypeScript, for
// PostgreSQL, MySQL or SQLite.
import { jsKey, jsString as quote } from '#lib/markup/style-object.js'
import { camelCase, safeStart } from './json-shape.js'
import { parseSql, typeName } from './sql-ddl.js'

const options = (entries) => {
  const set = entries.filter(([, value]) => value !== undefined && value !== false)
  return set.length ? `{ ${set.map(([key, value]) => `${key}: ${value}`).join(', ')} }` : null
}
const first = (args) => (/^\d+$/.test(args[0] ?? '') ? args[0] : undefined)
const second = (args) => (/^\d+$/.test(args[1] ?? '') ? args[1] : undefined)

// Each entry gives [builder, options, kind]: kind is the JavaScript type a
// default is written as ('number', 'boolean', 'string'), 'time' for columns
// with defaultNow(), or 'other' for defaults kept as SQL.
const length = (builder) => (type) => [builder, options([['length', first(type.args)]]), 'string']
const plain = (builder, kind) => () => [builder, null, kind]
const precise = (builder) => (type) => [
  builder,
  options([
    ['precision', first(type.args)],
    ['scale', second(type.args)],
  ]),
  'string',
]

const pgTime = (builder, zone) => (type) => [
  builder,
  options([
    ['precision', first(type.args)],
    ['withTimezone', zone],
  ]),
  builder === 'timestamp' ? 'time' : 'string',
]

const POSTGRESQL = {
  smallint: (type) => [type.serial ? 'smallserial' : 'smallint', null, 'number'],
  integer: (type) => [type.serial ? 'serial' : 'integer', null, 'number'],
  bigint: (type) => [type.serial ? 'bigserial' : 'bigint', "{ mode: 'number' }", 'number'],
  boolean: plain('boolean', 'boolean'),
  text: plain('text', 'string'),
  varchar: length('varchar'),
  char: length('char'),
  uuid: plain('uuid', 'string'),
  numeric: precise('numeric'),
  real: plain('real', 'number'),
  'double precision': plain('doublePrecision', 'number'),
  timestamp: pgTime('timestamp', false),
  timestamptz: pgTime('timestamp', true),
  date: plain('date', 'string'),
  time: pgTime('time', false),
  timetz: pgTime('time', true),
  json: plain('json', 'other'),
  jsonb: plain('jsonb', 'other'),
  inet: plain('inet', 'string'),
  cidr: plain('cidr', 'string'),
  macaddr: plain('macaddr', 'string'),
  interval: plain('interval', 'string'),
  bit: (type) => ['bit', `{ dimensions: ${first(type.args) ?? 1} }`, 'string'],
}

const whole = (builder) => (type) => [builder, options([['unsigned', type.unsigned]]), 'number']
// Only timestamp has defaultNow() in MySQL; datetime keeps its default as SQL.
const fraction = (builder, kind) => (type) => [builder, options([['fsp', first(type.args)]]), kind]

const MYSQL = {
  tinyint: (type) => (type.args[0] === '1' ? ['boolean', null, 'boolean'] : whole('tinyint')(type)),
  boolean: plain('boolean', 'boolean'),
  smallint: whole('smallint'),
  mediumint: whole('mediumint'),
  int: whole('int'),
  bigint: (type) => [
    'bigint',
    options([
      ['mode', "'number'"],
      ['unsigned', type.unsigned],
    ]),
    'number',
  ],
  decimal: precise('decimal'),
  float: plain('float', 'number'),
  double: plain('double', 'number'),
  real: plain('real', 'number'),
  // MySQL has no varchar without a length.
  varchar: (type) => ['varchar', `{ length: ${first(type.args) ?? 255} }`, 'string'],
  char: length('char'),
  text: plain('text', 'string'),
  tinytext: plain('tinytext', 'string'),
  mediumtext: plain('mediumtext', 'string'),
  longtext: plain('longtext', 'string'),
  date: plain('date', 'other'),
  datetime: fraction('datetime', 'other'),
  timestamp: fraction('timestamp', 'time'),
  time: (type) => ['time', options([['fsp', first(type.args)]]), 'string'],
  year: plain('year', 'number'),
  json: plain('json', 'other'),
  binary: length('binary'),
  varbinary: (type) => ['varbinary', `{ length: ${first(type.args) ?? 255} }`, 'string'],
}

/** SQLite decides by the words in a type's name. */
function sqliteBuilder(type) {
  const { name } = type
  if (/bool/.test(name)) return ['integer', "{ mode: 'boolean' }", 'boolean']
  if (/int/.test(name)) return ['integer', null, 'number']
  if (/json/.test(name)) return ['text', "{ mode: 'json' }", 'other']
  // Dates are kept as the text SQLite's CURRENT_TIMESTAMP writes.
  if (/char|clob|text|uuid|date|time/.test(name)) return ['text', null, 'string']
  if (/blob|binary/.test(name) || name === '') return ['blob', null, 'other']
  if (/real|floa|doub/.test(name)) return ['real', null, 'number']
  return /dec|numeric/.test(name) ? ['numeric', null, 'string'] : null
}

const DIALECTS = {
  postgresql: { module: 'drizzle-orm/pg-core', table: 'pgTable', any: 'AnyPgColumn' },
  mysql: { module: 'drizzle-orm/mysql-core', table: 'mysqlTable', any: 'AnyMySqlColumn' },
  sqlite: { module: 'drizzle-orm/sqlite-core', table: 'sqliteTable', any: 'AnySQLiteColumn' },
}

const RESERVED = new Set(
  (
    'break case catch class const continue debugger default delete do else enum export extends false ' +
    'finally for function if import in instanceof new null return super switch this throw true try ' +
    'typeof var void while with yield let static await sql'
  ).split(' '),
)

const sqlTemplate = (text) => `sql\`${text.replace(/[\\`]/g, '\\$&').replace(/\$\{/g, '\\${')}\``

export function sqlToDrizzle(text, { database = 'postgresql' } = {}) {
  const schema = parseSql(text)
  const dialect = DIALECTS[database]
  const imports = new Set([dialect.table])
  let usesSql = false
  let usesAny = false
  const used = new Set()
  const unique = (base) => {
    let name = RESERVED.has(base) ? `${base}Table` : base
    for (let n = 2; used.has(name); n++) name = `${base}${n}`
    used.add(name)
    return name
  }
  const identifier = (name, fallback) => safeStart(camelCase(name), fallback)

  // Tables are named first, so that a reference can point at a later one.
  const tables = schema.tables.map((table) => {
    const keys = new Set()
    return {
      table,
      name: unique(identifier(table.name, 'table')),
      keys: new Map(
        table.columns.map((column) => {
          const base = identifier(column.name, 'column')
          let key = base
          for (let n = 2; keys.has(key); n++) key = `${base}${n}`
          keys.add(key)
          return [column.name.toLowerCase(), key]
        }),
      ),
    }
  })
  const tableOf = (name) => tables.find((t) => t.table.name.toLowerCase() === name.toLowerCase())

  const enums = new Map()
  const blocks = []
  if (database === 'postgresql') {
    for (const item of schema.enums) {
      const name = unique(`${identifier(item.name, 'value')}Enum`)
      enums.set(item.name.toLowerCase(), { name, values: item.values })
      imports.add('pgEnum')
      blocks.push(
        `export const ${name} = pgEnum(${quote(item.name)}, [${item.values.map(quote).join(', ')}])`,
      )
    }
  }

  // Types Drizzle has no builder for keep their SQL type through customType().
  const customs = new Map()
  const custom = (type) => {
    const args = type.args.length ? `(${type.args.join(', ')})` : ''
    const sqlType = `${type.name}${args}`
    if (!customs.has(sqlType)) {
      imports.add('customType')
      const name = unique(identifier(type.name, 'custom'))
      customs.set(sqlType, name)
      blocks.push(
        `// Drizzle has no column type for "${sqlType}": this one keeps the SQL type, and its values are not typed.\n` +
          `const ${name} = customType<{ data: unknown }>({ dataType: () => ${quote(sqlType)} })`,
      )
    }
    return [customs.get(sqlType), null, 'other', true]
  }

  const builderFor = (column) => {
    const { type } = column
    if (type.name === 'enum' && database === 'mysql') {
      return ['mysqlEnum', `[${type.values.map(quote).join(', ')}]`, 'string', false, type.values]
    }
    const own = enums.get(type.name.toLowerCase())
    if (own) return [own.name, null, 'string', true, own.values]
    if (database === 'sqlite') return sqliteBuilder(type) ?? custom(type)
    const table = database === 'mysql' ? MYSQL : POSTGRESQL
    const name = typeName(database, type.name)
    return Object.hasOwn(table, name) ? table[name](type) : custom(type)
  }

  const defaultCall = (column, builder, kind, allowed) => {
    const value = column.default
    if (!value || value.kind === 'null' || column.autoIncrement) return ''
    const raw = () => {
      usesSql = true
      return `.default(${sqlTemplate(value.sql)})`
    }
    if (column.type.array > 0) return raw()
    if (value.kind === 'now') return kind === 'time' ? '.defaultNow()' : raw()
    if (value.kind === 'expression') {
      return builder === 'uuid' && /^(gen_random_uuid|uuid_generate_v4)\(\)$/i.test(value.sql)
        ? '.defaultRandom()'
        : raw()
    }
    const text = String(value.value)
    if (kind === 'boolean') return `.default(${/^(true|1|t)$/i.test(text)})`
    // A number JavaScript cannot hold exactly stays as SQL.
    if (kind === 'number') {
      const exact =
        /^-?\d+(\.\d+)?$/.test(text) && Math.abs(Number(text)) <= Number.MAX_SAFE_INTEGER
      return exact ? `.default(${text})` : raw()
    }
    // A default that is not one of an enum's values stays as SQL.
    const fits = kind === 'string' && (!allowed || allowed.includes(text))
    return fits ? `.default(${quote(text)})` : raw()
  }

  for (const entry of tables) {
    const { table, name, keys } = entry
    const single = (list) => (list.length === 1 ? list[0].toLowerCase() : null)
    const columns = (list) => list.map((column) => `table.${keys.get(column.toLowerCase())}`)
    const primary = single(table.primaryKey)
    const target = (key) => {
      const parent = tableOf(key.table)
      return key.refColumns.map(
        (column) => `${parent.name}.${parent.keys.get(column.toLowerCase())}`,
      )
    }

    const lines = []
    for (const column of table.columns) {
      const key = keys.get(column.name.toLowerCase())
      const [builder, config, kind, own, allowed] = builderFor(column)
      if (!own) imports.add(builder)
      let code = `${builder}(${[quote(column.name), config].filter(Boolean).join(', ')})`
      code += '.array()'.repeat(database === 'postgresql' ? column.type.array : 0)
      const isPrimary = primary === column.name.toLowerCase()
      if (column.identity) {
        code +=
          column.identity === 'always'
            ? '.generatedAlwaysAsIdentity()'
            : '.generatedByDefaultAsIdentity()'
      }
      if (column.generated) {
        usesSql = true
        code += `.generatedAlwaysAs(${sqlTemplate(column.generated)})`
      }
      if (database === 'mysql' && column.autoIncrement) code += '.autoincrement()'
      if (isPrimary) {
        code +=
          database === 'sqlite' && column.autoIncrement
            ? '.primaryKey({ autoIncrement: true })'
            : '.primaryKey()'
      } else if (column.notNull && !column.type.serial) code += '.notNull()'
      const alone = table.indexes.find(
        (index) => index.unique && single(index.columns) === column.name.toLowerCase(),
      )
      if (alone && !isPrimary) code += `.unique(${alone.name ? quote(alone.name) : ''})`
      code += defaultCall(column, builder, kind, allowed)
      if (database === 'mysql' && column.onUpdateNow) code += '.onUpdateNow()'
      const foreign = table.foreignKeys.find(
        (key) => single(key.columns) === column.name.toLowerCase(),
      )
      if (foreign) {
        const actions = options([
          ['onDelete', foreign.onDelete && quote(foreign.onDelete)],
          ['onUpdate', foreign.onUpdate && quote(foreign.onUpdate)],
        ])
        // A table that points at itself needs the return type spelled out.
        const self = tableOf(foreign.table) === entry
        usesAny ||= self
        code += `.references(${self ? `(): ${dialect.any}` : '()'} => ${target(foreign)[0]}${actions ? `, ${actions}` : ''})`
      }
      if (column.comment) lines.push(`// ${column.comment.replace(/\s+/g, ' ')}`)
      lines.push(`${jsKey(key)}: ${code},`)
    }

    const extras = []
    if (table.primaryKey.length > 1) {
      imports.add('primaryKey')
      extras.push(`primaryKey({ columns: [${columns(table.primaryKey).join(', ')}] })`)
    }
    for (const index of table.indexes) {
      if (index.unique && index.columns.length === 1) continue
      const builder = index.unique ? 'unique' : 'index'
      imports.add(builder)
      // An index needs a name; PostgreSQL's own pattern is used when the SQL gave none.
      const given =
        index.name ?? (index.unique ? null : `${table.name}_${index.columns.join('_')}_idx`)
      extras.push(
        `${builder}(${given ? quote(given) : ''}).on(${columns(index.columns).join(', ')})`,
      )
    }
    for (const key of table.foreignKeys) {
      if (key.columns.length < 2) continue
      imports.add('foreignKey')
      const actions = ['onDelete', 'onUpdate']
        .filter((event) => key[event])
        .map((event) => `.${event}(${quote(key[event])})`)
        .join('')
      extras.push(
        `foreignKey({ columns: [${columns(key.columns).join(', ')}], foreignColumns: [${target(key).join(', ')}] })${actions}`,
      )
    }

    // Laid out the way Prettier writes a call whose arguments do not fit on a line.
    const indent = (list, by) => list.map((line) => `${by}${line}`).join('\n')
    const start = `export const ${name} = ${dialect.table}(`
    const body = extras.length
      ? `${start}\n  ${quote(table.name)},\n  {\n${indent(lines, '    ')}\n  },\n` +
        `  (table) => [\n${indent(
          extras.map((line) => `${line},`),
          '    ',
        )}\n  ],\n)`
      : `${start}${quote(table.name)}, {\n${indent(lines, '  ')}\n})`
    blocks.push([...table.skipped.map((note) => `// ${note}`), body].join('\n'))
  }

  const names = [...imports].sort((a, b) => a.localeCompare(b))
  if (usesAny) names.unshift(`type ${dialect.any}`)
  const oneLine = `import { ${names.join(', ')} } from '${dialect.module}'`
  const header = [
    ...(usesSql ? [`import { sql } from 'drizzle-orm'`] : []),
    oneLine.length > 80
      ? `import {\n${names.map((item) => `  ${item},`).join('\n')}\n} from '${dialect.module}'`
      : oneLine,
  ]
  return [header.join('\n'), ...blocks].join('\n\n')
}
