// A database schema from sample JSON: a Mongoose schema for documents, or a
// MySQL table for rows. Both read one object, or an array of objects.
import { parseJsonTree } from '#lib/data/json.js'
import { jsKey, jsString } from '#lib/markup/style-object.js'
import { ToolError } from '#toolkit/tool-error.js'
import { camelCase, pascalCase, safeStart } from './json-shape.js'

const DATE = /^\d{4}-\d{2}-\d{2}$/
const DATE_TIME = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?$/
const TIME = /^\d{2}:\d{2}:\d{2}$/

const isNull = (node) => node.raw === 'null'

function readRows(text) {
  const { tree } = parseJsonTree(text)
  const rows = tree.type === 'array' ? tree.items : [tree]
  if (rows.length === 0 || rows.some((row) => row.type !== 'object')) {
    throw new ToolError('The JSON must be an object, or an array of objects.')
  }
  return rows
}

/**
 * The keys of a list of objects, in the order they first appear, each with
 * its values that are not null. A key is required when every object has it
 * with a value.
 */
function columnsOf(rows) {
  const columns = new Map()
  for (const row of rows) {
    // A key written twice in one object counts once, with its last value.
    const members = new Map(row.members.map(({ key, value }) => [key.value, value]))
    for (const [key, value] of members) {
      if (!columns.has(key)) columns.set(key, { key, values: [], filled: 0 })
      const column = columns.get(key)
      if (!isNull(value)) {
        column.values.push(value)
        column.filled++
      }
    }
  }
  return [...columns.values()].map(({ key, values, filled }) => ({
    key,
    values,
    required: filled === rows.length,
  }))
}

// ---------------------------------------------------------------- Mongoose

const MIXED = 'Schema.Types.Mixed'
const OBJECT_ID = 'Schema.Types.ObjectId'

// MongoDB's extended JSON writes these types as an object with one key.
const EXTENDED = {
  $oid: OBJECT_ID,
  $date: 'Date',
  $numberDecimal: 'Schema.Types.Decimal128',
  $numberLong: 'BigInt',
  $numberInt: 'Number',
  $numberDouble: 'Number',
}

function mongooseKind(node) {
  if (node.type === 'string') {
    if (DATE.test(node.value) || DATE_TIME.test(node.value)) return 'Date'
    return /^[0-9a-f]{24}$/i.test(node.value) ? OBJECT_ID : 'String'
  }
  if (node.type === 'number') return 'Number'
  if (node.type === 'literal') return 'Boolean'
  if (node.type === 'array') return 'array'
  const [only] = node.members
  const extended = node.members.length === 1 && Object.hasOwn(EXTENDED, only.key.value)
  return extended ? EXTENDED[only.key.value] : 'object'
}

/**
 * What a list of values is: { type }, { array } of the same, or { fields }.
 * A nested object is part of its document, so its fields can be required only
 * when the object is always there (`sure`); an object in an array is a
 * document of its own.
 */
function describe(values, sure) {
  const kinds = new Set(values.map(mongooseKind))
  // Text that only sometimes looks like a date or an id is text.
  const texts = ['String', 'Date', OBJECT_ID]
  if (kinds.has('String') && [...kinds].every((kind) => texts.includes(kind))) {
    return { type: 'String' }
  }
  // Nothing is known of an empty list, and values of several kinds fit no one type.
  if (kinds.size !== 1) return { type: MIXED }
  const [kind] = kinds
  if (kind === 'array') {
    const items = values.flatMap((node) => node.items).filter((node) => !isNull(node))
    return { array: describe(items, true) }
  }
  if (kind !== 'object') return { type: kind }
  const fields = columnsOf(values)
  return fields.length > 0 ? { fields: fields.map(field(sure)) } : { type: MIXED }
}

const field =
  (sure) =>
  ({ key, values, required }) => ({
    key,
    required: required && sure,
    ...describe(values, required && sure),
  })

function printFields(fields, indent) {
  const lines = fields.map(
    (item) => `${indent}  ${jsKey(item.key)}: ${printField(item, `${indent}  `)},`,
  )
  return `{\n${lines.join('\n')}\n${indent}}`
}

function printType(item, indent) {
  if (item.fields) return printFields(item.fields, indent)
  if (!item.array) return item.type
  // Prettier gives an object in an array its own lines.
  return item.array.fields
    ? `[\n${indent}  ${printFields(item.array.fields, `${indent}  `)},\n${indent}]`
    : `[${printType(item.array, indent)}]`
}

function printField(item, indent) {
  const type = printType(item, indent)
  // In a schema, { type: … } declares a type, so a key named "type" is written in full.
  if (item.key === 'type') {
    return type.includes('\n')
      ? `{\n${indent}  type: ${printType(item, `${indent}  `)},\n${indent}}`
      : `{ type: ${type} }`
  }
  // An array starts empty and an object holds its own fields: neither is marked required.
  return item.required && item.type ? `{ type: ${type}, required: true }` : type
}

export const MODEL_NAME_FIELD = {
  id: 'modelName',
  type: 'text',
  label: 'Model name',
  default: 'Item',
}

export function jsonToMongoose(text, { modelName = 'Item' } = {}) {
  if (!/[A-Za-z]/.test(modelName))
    throw new ToolError('Enter a model name with at least one letter.')
  const pascal = safeStart(pascalCase(modelName), 'Model')
  const model = pascal === 'Schema' ? 'SchemaModel' : pascal
  const variable = `${safeStart(camelCase(modelName), 'model')}Schema`

  const all = columnsOf(readRows(text)).map(field(true))
  const isDate = (key) => all.some((item) => item.key === key && item.type === 'Date')
  // Mongoose writes createdAt and updatedAt itself when asked to.
  const timestamps = isDate('createdAt') && isDate('updatedAt')
  const fields = all.filter(
    (item) =>
      item.key !== '__v' &&
      // Mongoose adds an ObjectId _id of its own.
      !(item.key === '_id' && item.type === OBJECT_ID) &&
      !(timestamps && ['createdAt', 'updatedAt'].includes(item.key)),
  )
  const definition = fields.length ? printFields(fields, timestamps ? '  ' : '') : '{}'
  const call = timestamps
    ? `new Schema(\n  ${definition},\n  { timestamps: true },\n)`
    : `new Schema(${definition})`
  return [
    `import { model, Schema } from 'mongoose'`,
    `const ${variable} = ${call}`,
    `export const ${model} = model(${jsString(model)}, ${variable})`,
  ].join('\n\n')
}

// ------------------------------------------------------------------- MySQL

const INT_MAX = 2147483647n
const BIGINT_MAX = 9223372036854775807n
const bytes = (text) => new TextEncoder().encode(text).length

function textType(texts) {
  // A column with no value in any row: text is the widest guess.
  if (texts.length === 0) return 'VARCHAR(255)'
  if (texts.every((text) => DATE.test(text))) return 'DATE'
  if (texts.every((text) => DATE_TIME.test(text))) return 'DATETIME'
  if (texts.every((text) => TIME.test(text))) return 'TIME'
  if (texts.every((text) => [...text].length <= 255)) return 'VARCHAR(255)'
  return texts.every((text) => bytes(text) <= 65535) ? 'TEXT' : 'LONGTEXT'
}

function integerType(values) {
  const fits = (max) =>
    values.every((node) => BigInt(node.raw) <= max && BigInt(node.raw) >= -max - 1n)
  if (fits(INT_MAX)) return 'INT'
  return fits(BIGINT_MAX) ? 'BIGINT' : 'DECIMAL(65, 0)'
}

function mysqlKind(node) {
  if (node.type === 'number') return /^-?\d+$/.test(node.raw) ? 'integer' : 'number'
  return node.type === 'literal' ? 'boolean' : node.type === 'string' ? 'string' : 'json'
}

function mysqlType(values) {
  const kinds = new Set(values.map(mysqlKind))
  if (kinds.has('json')) return 'JSON'
  const [kind] = kinds
  if (kinds.size === 1) {
    if (kind === 'boolean') return 'BOOLEAN'
    if (kind === 'integer') return integerType(values)
    if (kind === 'number') return 'DOUBLE'
  }
  if (kinds.size === 2 && kinds.has('integer') && kinds.has('number')) return 'DOUBLE'
  // Text, or values of several kinds: a column of text holds them.
  return textType(values.map((node) => (node.type === 'string' ? node.value : node.raw)))
}

const quoteName = (name) => `\`${name.replace(/`/g, '``')}\``

export const TABLE_NAME_FIELD = {
  id: 'tableName',
  type: 'text',
  label: 'Table name',
  default: 'items',
}

export function jsonToMysql(text, { tableName = 'items' } = {}) {
  if (tableName.trim() === '') throw new ToolError('Enter a table name.')
  const rows = readRows(text)
  const used = new Set()
  const columns = columnsOf(rows).map(({ key, values, required }) => {
    if (key.trim() === '')
      throw new ToolError('A key is empty: MySQL needs a name for every column.')
    // Column names differ by more than their case in MySQL.
    let name = key
    for (let n = 2; used.has(name.toLowerCase()); n++) name = `${key}_${n}`
    used.add(name.toLowerCase())
    return { name, values, type: mysqlType(values), required }
  })
  const lines = columns.map(
    ({ name, type, required }) => `  ${quoteName(name)} ${type}${required ? ' NOT NULL' : ''}`,
  )
  // An id that every row has, each with its own value, is the primary key.
  const id = columns.find(
    (column) =>
      column.name.toLowerCase() === 'id' &&
      column.required &&
      ['INT', 'BIGINT', 'VARCHAR(255)'].includes(column.type) &&
      new Set(column.values.map((node) => node.raw)).size === rows.length,
  )
  if (id) lines.push(`  PRIMARY KEY (${quoteName(id.name)})`)
  return `CREATE TABLE ${quoteName(tableName.trim())} (\n${lines.join(',\n')}\n) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`
}
