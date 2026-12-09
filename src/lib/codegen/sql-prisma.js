// SQL table definitions as Prisma models, close to what "prisma db pull"
// writes: native types as @db attributes, relations from foreign keys, and
// @map / @@map wherever a name was changed to fit Prisma's naming.
import { camelCase, pascalCase } from './json-shape.js'
import { parseSql, singularName, typeName } from './sql-ddl.js'

const db = (name, args = []) => `@db.${name}${args.length ? `(${args.join(', ')})` : ''}`

/** numeric(10) is numeric(10, 0): Prisma wants both numbers. */
const decimal = (a) => ['Decimal', a.length ? db('Decimal', [a[0], a[1] ?? '0']) : null]

// Each entry: [Prisma type, native attribute or null]. `a` holds the type's arguments.
const POSTGRESQL = {
  smallint: () => ['Int', db('SmallInt')],
  integer: () => ['Int', null],
  bigint: () => ['BigInt', null],
  boolean: () => ['Boolean', null],
  text: () => ['String', null],
  varchar: (a) => ['String', db('VarChar', a)],
  char: (a) => ['String', db('Char', a.length ? a : ['1'])],
  uuid: () => ['String', db('Uuid')],
  citext: () => ['String', db('Citext')],
  inet: () => ['String', db('Inet')],
  xml: () => ['String', db('Xml')],
  numeric: decimal,
  money: () => ['Decimal', db('Money')],
  real: () => ['Float', db('Real')],
  'double precision': () => ['Float', null],
  timestamp: (a) => ['DateTime', db('Timestamp', a.length ? a : ['6'])],
  timestamptz: (a) => ['DateTime', db('Timestamptz', a.length ? a : ['6'])],
  date: () => ['DateTime', db('Date')],
  time: (a) => ['DateTime', db('Time', a.length ? a : ['6'])],
  timetz: (a) => ['DateTime', db('Timetz', a.length ? a : ['6'])],
  json: () => ['Json', db('Json')],
  jsonb: () => ['Json', null],
  bytea: () => ['Bytes', null],
}

const unsigned = (type, name) => (type.unsigned ? db(`Unsigned${name}`) : db(name))

const MYSQL = {
  tinyint: (a, type) => (a[0] === '1' ? ['Boolean', null] : ['Int', unsigned(type, 'TinyInt')]),
  boolean: () => ['Boolean', null],
  smallint: (a, type) => ['Int', unsigned(type, 'SmallInt')],
  mediumint: (a, type) => ['Int', unsigned(type, 'MediumInt')],
  int: (a, type) => ['Int', type.unsigned ? db('UnsignedInt') : null],
  bigint: (a, type) => ['BigInt', type.unsigned ? db('UnsignedBigInt') : null],
  decimal: decimal,
  float: () => ['Float', db('Float')],
  double: () => ['Float', null],
  real: () => ['Float', null],
  // MySQL has no varchar or varbinary without a length.
  varchar: (a) => ['String', db('VarChar', a.length ? a : ['255'])],
  char: (a) => ['String', db('Char', a.length ? a : ['1'])],
  text: () => ['String', db('Text')],
  tinytext: () => ['String', db('TinyText')],
  mediumtext: () => ['String', db('MediumText')],
  longtext: () => ['String', db('LongText')],
  date: () => ['DateTime', db('Date')],
  datetime: (a) => ['DateTime', db('DateTime', a.length ? a : ['0'])],
  timestamp: (a) => ['DateTime', db('Timestamp', a.length ? a : ['0'])],
  time: (a) => ['DateTime', db('Time', a.length ? a : ['0'])],
  year: () => ['Int', db('Year')],
  json: () => ['Json', null],
  blob: () => ['Bytes', db('Blob')],
  tinyblob: () => ['Bytes', db('TinyBlob')],
  mediumblob: () => ['Bytes', db('MediumBlob')],
  longblob: () => ['Bytes', null],
  binary: (a) => ['Bytes', db('Binary', a.length ? a : ['1'])],
  varbinary: (a) => ['Bytes', db('VarBinary', a.length ? a : ['255'])],
}

/** SQLite decides by the words in a type's name; it has no native types to note. */
function sqliteType(name) {
  if (/bool/.test(name)) return 'Boolean'
  if (/bigint|int8/.test(name)) return 'BigInt'
  if (/int/.test(name)) return 'Int'
  if (/char|clob|text|uuid/.test(name)) return 'String'
  if (/blob|binary/.test(name) || name === '') return 'Bytes'
  if (/real|floa|doub/.test(name)) return 'Float'
  if (/date|time/.test(name)) return 'DateTime'
  if (/dec|numeric/.test(name)) return 'Decimal'
  return /json/.test(name) ? 'Json' : null
}

const ACTIONS = {
  cascade: 'Cascade',
  restrict: 'Restrict',
  'set null': 'SetNull',
  'set default': 'SetDefault',
  'no action': 'NoAction',
}

const quote = (text) => JSON.stringify(text)

/** Prisma names start with a letter: "_2fa" becomes "field_2fa". */
const letterFirst = (name, prefix) =>
  /^[A-Za-z]/.test(name)
    ? name
    : `${prefix}${name === '' || name.startsWith('_') ? '' : '_'}${name}`
const lowerFirst = (name) => name.charAt(0).toLowerCase() + name.slice(1)

/** A name not yet in `used`, which it joins: posts, posts2, posts3. */
function unique(base, used) {
  let name = base
  for (let n = 2; used.has(name); n++) name = `${base}${n}`
  used.add(name)
  return name
}

export function sqlToPrisma(text, { database = 'postgresql' } = {}) {
  const schema = parseSql(text)
  const usedNames = new Set()
  const enums = new Map()
  const addEnum = (dbName, values, mapped) => {
    const name = unique(letterFirst(pascalCase(dbName), 'Enum'), usedNames)
    // Each value's Prisma name: letters, digits and underscores, starting with a letter.
    const taken = new Set()
    const names = new Map(
      values.map((value) => {
        const clean = value.replace(/[^A-Za-z0-9_]+/g, '_').replace(/^_+|_+$/g, '')
        return [value, unique(letterFirst(clean, 'VALUE'), taken)]
      }),
    )
    enums.set(dbName.toLowerCase(), { name, dbName: mapped ? dbName : null, names })
    return name
  }
  if (database === 'postgresql') {
    for (const item of schema.enums) addEnum(item.name, item.values, true)
  }
  const models = schema.tables.map((table) => ({
    table,
    name: unique(letterFirst(pascalCase(singularName(table.name)), 'Model'), usedNames),
    fields: [],
    used: new Set(),
  }))
  const modelOf = (tableName) =>
    models.find((m) => m.table.name.toLowerCase() === tableName.toLowerCase())

  const scalar = (model, column) => {
    const { type } = column
    if (type.name === 'enum' && database === 'mysql') {
      return [addEnum(`${model.name}_${column.name}`, type.values, false), null]
    }
    if (enums.has(type.name.toLowerCase())) return [enums.get(type.name.toLowerCase()).name, null]
    if (database === 'sqlite') {
      const affinity = sqliteType(type.name)
      return affinity ? [affinity, null] : [`Unsupported(${quote(type.name)})`, null]
    }
    const table = database === 'mysql' ? MYSQL : POSTGRESQL
    const name = typeName(database, type.name)
    const found = Object.hasOwn(table, name) && table[name](type.args, type)
    if (found) return found
    const args = type.args.length ? `(${type.args.join(', ')})` : ''
    return [`Unsupported(${quote(type.name + args)})`, null]
  }

  const defaultValue = (column, prismaType) => {
    if (column.autoIncrement) return '@default(autoincrement())'
    const value = column.default
    if (!value || value.kind === 'null') return null
    // now() is only for a DateTime; in a text column the call stays as SQL.
    if (value.kind === 'now' && prismaType === 'DateTime') return '@default(now())'
    if (value.kind === 'now' || value.kind === 'expression') {
      return `@default(dbgenerated(${quote(value.sql)}))`
    }
    const text = String(value.value)
    if (prismaType === 'Boolean') return `@default(${/^(true|1|t)$/i.test(text)})`
    if (['Float', 'Decimal'].includes(prismaType) && /^-?\d+(\.\d+)?$/.test(text)) {
      return `@default(${text})`
    }
    if (['Int', 'BigInt'].includes(prismaType) && /^-?\d+(\.0*)?$/.test(text)) {
      return `@default(${text.replace(/\..*$/, '')})`
    }
    if (prismaType === 'String') return `@default(${quote(text)})`
    const enumType = [...enums.values()].find((item) => item.name === prismaType)
    if (enumType?.names.has(text)) return `@default(${enumType.names.get(text)})`
    return `@default(dbgenerated(${quote(value.sql)}))`
  }

  for (const model of models) {
    const { table } = model
    // Columns that are unique on their own, with the constraint's name if it has one.
    const singleUnique = new Map(
      table.indexes
        .filter((index) => index.unique && index.columns.length === 1)
        .map((index) => [index.columns[0], index.name]),
    )
    for (const column of table.columns) {
      const name = unique(letterFirst(camelCase(column.name), 'field'), model.used)
      const [type, native] = scalar(model, column)
      const list = column.type.array > 0 && database === 'postgresql'
      const attributes = []
      if (table.primaryKey.length === 1 && table.primaryKey[0] === column.name)
        attributes.push('@id')
      else if (singleUnique.has(column.name)) {
        const map = singleUnique.get(column.name)
        attributes.push(map ? `@unique(map: ${quote(map)})` : '@unique')
      }
      const fallback = defaultValue(column, type)
      if (fallback && !list) attributes.push(fallback)
      if (column.onUpdateNow) attributes.push('@updatedAt')
      if (name !== column.name) attributes.push(`@map(${quote(column.name)})`)
      if (native) attributes.push(native)
      model.fields.push({
        name,
        column: column.name,
        type: `${type}${list ? '[]' : column.notNull ? '' : '?'}`,
        attributes,
        comment: column.comment,
      })
    }
  }

  const fieldOf = (model, column) =>
    model.fields.find((f) => f.column?.toLowerCase() === column.toLowerCase())
  // Prisma can only use a table that has a primary key, or a unique set of
  // columns that are never null.
  for (const model of models) {
    const { table } = model
    model.ignored =
      table.primaryKey.length === 0 &&
      !table.indexes.some(
        (index) => index.unique && index.columns.every((c) => /^\w+$/.test(fieldOf(model, c).type)),
      )
  }

  // Relations: a field on the table with the foreign key, and one back on the other.
  const links = []
  for (const model of models) {
    for (const key of model.table.foreignKeys) {
      const parent = modelOf(key.table)
      const from = key.columns.map((column) => fieldOf(model, column))
      const to = key.refColumns.map((column) => fieldOf(parent, column))
      links.push({ model, parent, key, from, to })
    }
  }
  for (const link of links) {
    const { model, parent, key, from, to } = link
    const pair = links.filter((other) => other.model === model && other.parent === parent)
    const stem = from.length === 1 ? from[0].name.replace(/(_id|Id|ID)$/, '') : ''
    const base = stem && stem !== from[0].name ? stem : lowerFirst(parent.name)
    const name = unique(base, model.used)
    // Two relations between the same models, or a model with itself, need names to tell them apart.
    const label = pair.length > 1 || model === parent ? `${quote(`${model.name}_${name}`)}, ` : ''
    const actions = ['onDelete', 'onUpdate']
      .filter((event) => key[event])
      .map((event) => `, ${event}: ${ACTIONS[key[event]]}`)
      .join('')
    const optional = from.some((field) => field.type.endsWith('?'))
    model.fields.push({
      name,
      type: `${parent.name}${optional ? '?' : ''}`,
      attributes: [
        `@relation(${label}fields: [${from.map((f) => f.name).join(', ')}], references: [${to.map((f) => f.name).join(', ')}]${actions})`,
      ],
    })
    // One row at most on the other side when the foreign key is unique.
    const columns = key.columns.join()
    const one =
      model.table.primaryKey.join() === columns ||
      model.table.indexes.some((index) => index.unique && index.columns.join() === columns)
    const back = lowerFirst(one ? model.name : pascalCase(model.table.name))
    link.back = {
      name: unique(pair.length > 1 ? `${back}${pascalCase(name)}` : back, parent.used),
      type: `${model.name}${one ? '?' : '[]'}`,
      attributes: [
        ...(label ? [`@relation(${label.slice(0, -2)})`] : []),
        // Prisma asks for this on a field that points at a table it cannot use.
        ...(model.ignored ? ['@ignore'] : []),
      ],
    }
  }
  for (const link of links) link.parent.fields.push(link.back)

  const blocks = models.map((model) => {
    const { table, fields } = model
    const nameWidth = Math.max(...fields.map((field) => field.name.length))
    const typeWidth = Math.max(...fields.map((field) => field.type.length))
    const lines = fields.flatMap((field) => {
      const row = [
        field.name.padEnd(nameWidth),
        field.type.padEnd(typeWidth),
        field.attributes.join(' '),
      ]
      const comment = field.comment ? [`  /// ${field.comment.replace(/\s+/g, ' ')}`] : []
      return [...comment, `  ${row.join(' ').trimEnd()}`]
    })
    const names = (columns) =>
      `[${columns.map((column) => fieldOf(model, column).name).join(', ')}]`
    const tail = []
    if (table.primaryKey.length > 1) tail.push(`@@id(${names(table.primaryKey)})`)
    // Unique constraints first, then indexes, as "prisma format" orders them.
    for (const wanted of [true, false]) {
      for (const index of table.indexes) {
        if (index.unique !== wanted || (index.columns.length < 2 && index.unique)) continue
        const map = index.name ? `, map: ${quote(index.name)}` : ''
        tail.push(`@@${index.unique ? 'unique' : 'index'}(${names(index.columns)}${map})`)
      }
    }
    if (model.name !== table.name) tail.push(`@@map(${quote(table.name)})`)
    const note =
      table.skipped.map((line) => `// ${line}\n`).join('') +
      (model.ignored
        ? '/// Prisma needs a primary key or a unique column that is never null to use this table.\n'
        : '')
    if (model.ignored) tail.push('@@ignore')
    return `${note}model ${model.name} {\n${lines.join('\n')}${tail.length ? `\n\n${tail.map((line) => `  ${line}`).join('\n')}` : ''}\n}`
  })

  for (const item of enums.values()) {
    const width = Math.max(...[...item.names.values()].map((name) => name.length))
    const lines = [...item.names].map(([value, name]) =>
      name === value ? `  ${name}` : `  ${name.padEnd(width)} @map(${quote(value)})`,
    )
    const map = item.dbName && item.dbName !== item.name ? `\n\n  @@map(${quote(item.dbName)})` : ''
    blocks.push(`enum ${item.name} {\n${lines.join('\n')}${map}\n}`)
  }
  return blocks.join('\n\n')
}
