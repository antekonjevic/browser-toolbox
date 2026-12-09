// JSON Schema as TypeScript types and Zod schemas. The definitions in $defs
// (or "definitions") become named types; a $ref to one uses its name.
import { readJson } from '#lib/data/json.js'
import { ToolError } from '#toolkit/tool-error.js'
import { pascalCase, requireRootName, safeStart } from './json-shape.js'

export const SCHEMA_NAME_FIELD = {
  id: 'rootName',
  type: 'text',
  label: 'Name, if the schema has no title',
  default: 'Root',
}

const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value)

/** Checks that a subschema is an object, true or false. */
function check(schema) {
  if (isObject(schema) || typeof schema === 'boolean') return schema
  throw new ToolError(
    `Every schema must be an object, true or false, but one is ${JSON.stringify(schema)}.`,
  )
}

const decodePointer = (part) => {
  let text = part
  try {
    text = decodeURIComponent(part)
  } catch {
    // Not percent-encoded after all.
  }
  return text.replace(/~1/g, '/').replace(/~0/g, '~')
}

/**
 * Reads the schema and names its parts. Returns:
 *   schema   the root schema
 *   root     the root type's name: the title if there is one, else rootName
 *   defs     [{ key, name, schema }] for $defs and definitions, in order
 *   target(ref)  { name } for the root or a definition, { schema } for
 *                another place in this document, or null
 */
export function readSchema(text, rootName = 'Root') {
  requireRootName(rootName)
  const schema = readJson(text)
  if (!isObject(schema)) {
    throw new ToolError('A JSON Schema is a JSON object, such as {"type": "object"}.')
  }
  const title = typeof schema.title === 'string' ? pascalCase(schema.title) : ''
  const root = safeStart(title || pascalCase(rootName), 'Root')
  const used = new Set([root])
  const defs = []
  for (const group of ['$defs', 'definitions']) {
    if (!isObject(schema[group])) continue
    for (const [key, value] of Object.entries(schema[group])) {
      const base = safeStart(pascalCase(key), 'Definition')
      let name = base
      for (let n = 2; used.has(name); n++) name = `${base}${n}`
      used.add(name)
      defs.push({ group, key, name, schema: check(value) })
    }
  }
  const target = (ref) => {
    if (typeof ref !== 'string' || !ref.startsWith('#')) return null
    if (ref === '#' || ref === '#/') return { name: root }
    const path = ref.slice(2).split('/').map(decodePointer)
    const def = path.length === 2 && defs.find((d) => d.group === path[0] && d.key === path[1])
    if (def) return { name: def.name }
    let node = schema
    for (const part of path) {
      if (node === null || typeof node !== 'object' || !Object.hasOwn(node, part)) return null
      node = node[part]
    }
    return isObject(node) || typeof node === 'boolean' ? { schema: node } : null
  }
  return { schema, root, defs, target }
}

/** The JSON types a schema allows, from "type" or from the keywords it uses. */
function typesOf(schema) {
  if (Array.isArray(schema.type)) return schema.type
  if (typeof schema.type === 'string') return [schema.type]
  if (
    ['properties', 'additionalProperties', 'patternProperties', 'required'].some((k) => k in schema)
  ) {
    return ['object']
  }
  return ['items', 'prefixItems'].some((k) => k in schema) ? ['array'] : []
}

/** The fixed items of a tuple and the schema of any further items. */
function tupleOf(schema) {
  const fixed = Array.isArray(schema.prefixItems)
    ? schema.prefixItems
    : Array.isArray(schema.items)
      ? schema.items
      : null
  if (!fixed) return null
  const rest = Array.isArray(schema.prefixItems) ? schema.items : schema.additionalItems
  return { fixed, rest: rest === undefined ? true : rest }
}

const IDENTIFIER = /^[A-Za-z_$][A-Za-z0-9_$]*$/
const unresolvedNote = (refs) =>
  [...refs].map((ref) => `// Not resolved, written as unknown: $ref ${JSON.stringify(ref)}`)

// ---- TypeScript ----------------------------------------------------------------

const grouped = (type) => (/ [|&] /.test(type) ? `(${type})` : type)

function docComment(schema, indent) {
  const lines = typeof schema.description === 'string' ? schema.description.split('\n') : []
  if (schema.deprecated === true) lines.push('@deprecated')
  if (lines.length === 0) return ''
  const safe = lines.map((line) => line.replace(/\*\//g, '*\\/'))
  if (safe.length === 1) return `${indent}/** ${safe[0]} */\n`
  return `${indent}/**\n${safe.map((line) => `${indent} * ${line}`.trimEnd()).join('\n')}\n${indent} */\n`
}

export function schemaToTypeScript(text, { rootName = 'Root' } = {}) {
  const { schema: rootSchema, root, defs, target } = readSchema(text, rootName)
  const unresolved = new Set()

  const objectType = (schema, depth) => {
    const properties = isObject(schema.properties) ? Object.entries(schema.properties) : []
    const extra = schema.additionalProperties
    if (properties.length === 0) {
      const patterns = isObject(schema.patternProperties)
        ? Object.values(schema.patternProperties)
        : []
      const values = isObject(extra) ? [extra] : patterns
      const value = values.length ? values.map((s) => type(s, depth)).join(' | ') : 'unknown'
      return `Record<string, ${value}>`
    }
    const indent = '  '.repeat(depth + 1)
    const required = new Set(Array.isArray(schema.required) ? schema.required : [])
    const lines = properties.map(([key, value]) => {
      const property = IDENTIFIER.test(key) ? key : JSON.stringify(key)
      const readonly = isObject(value) && value.readOnly === true ? 'readonly ' : ''
      const doc = isObject(value) ? docComment(value, indent) : ''
      return `${doc}${indent}${readonly}${property}${required.has(key) ? '' : '?'}: ${type(value, depth + 1)};`
    })
    // Other keys are allowed and typed; TypeScript needs one type that fits them all.
    if (isObject(extra)) lines.push(`${indent}[key: string]: unknown;`)
    return `{\n${lines.join('\n')}\n${'  '.repeat(depth)}}`
  }

  const arrayType = (schema, depth) => {
    const tuple = tupleOf(schema)
    if (!tuple) {
      return `${grouped('items' in schema ? type(schema.items, depth) : 'unknown')}[]`
    }
    const items = tuple.fixed.map((item) => type(item, depth))
    if (tuple.rest !== false) items.push(`...${grouped(type(tuple.rest, depth))}[]`)
    return `[${items.join(', ')}]`
  }

  const typed = (name, schema, depth) => {
    if (name === 'object') return objectType(schema, depth)
    if (name === 'array') return arrayType(schema, depth)
    return (
      { string: 'string', number: 'number', integer: 'number', boolean: 'boolean', null: 'null' }[
        name
      ] ?? 'unknown'
    )
  }

  // `seen` guards against a $ref that leads back to itself.
  const type = (value, depth, seen = []) => {
    const schema = check(value)
    if (schema === true) return 'unknown'
    if (schema === false) return 'never'
    let out
    if ('$ref' in schema) {
      const found = seen.includes(schema.$ref) ? null : target(schema.$ref)
      if (!found) unresolved.add(String(schema.$ref))
      out = !found ? 'unknown' : (found.name ?? type(found.schema, depth, [...seen, schema.$ref]))
    } else if ('const' in schema) out = JSON.stringify(schema.const)
    else if (Array.isArray(schema.enum)) {
      out = schema.enum.map((item) => JSON.stringify(item)).join(' | ') || 'never'
    } else {
      const all = []
      const types = typesOf(schema)
      if (types.length > 0) all.push(types.map((name) => typed(name, schema, depth)).join(' | '))
      if (Array.isArray(schema.allOf)) all.push(...schema.allOf.map((s) => type(s, depth)))
      for (const key of ['anyOf', 'oneOf']) {
        if (Array.isArray(schema[key]) && schema[key].length > 0) {
          all.push(schema[key].map((s) => type(s, depth)).join(' | '))
        }
      }
      out = all.length === 0 ? 'unknown' : all.length === 1 ? all[0] : all.map(grouped).join(' & ')
    }
    if (schema.nullable === true && !/(^| )null$/.test(out)) out += ' | null'
    return out
  }

  const declare = (name, schema) => {
    const doc = isObject(schema) ? docComment(schema, '') : ''
    const plain =
      isObject(schema) &&
      typesOf(schema).join() === 'object' &&
      isObject(schema.properties) &&
      Object.keys(schema.properties).length > 0 &&
      !['$ref', 'const', 'enum', 'allOf', 'anyOf', 'oneOf', 'nullable'].some((k) => k in schema)
    return plain
      ? `${doc}export interface ${name} ${objectType(schema, 0)}`
      : `${doc}export type ${name} = ${type(schema, 0)};`
  }

  const blocks = [declare(root, rootSchema), ...defs.map((def) => declare(def.name, def.schema))]
  return [unresolvedNote(unresolved).join('\n'), ...blocks].filter(Boolean).join('\n\n')
}

// ---- Zod -----------------------------------------------------------------------

const jsLiteral = (value) => (typeof value === 'string' ? quote(value) : JSON.stringify(value))
const quote = (text) => `'${text.replace(/[\\']/g, '\\$&').replace(/\n/g, '\\n')}'`

const STRING_FORMATS = {
  email: '.email()',
  uri: '.url()',
  url: '.url()',
  uuid: '.uuid()',
  'date-time': '.datetime()',
  date: '.date()',
  time: '.time()',
}

export function schemaToZod(text, { rootName = 'Root' } = {}) {
  const { schema: rootSchema, root, defs, target } = readSchema(text, rootName)
  const unresolved = new Set()
  const named = new Map([[root, rootSchema], ...defs.map((def) => [def.name, def.schema])])
  // Declarations in the order they can be written: what a schema uses first.
  const state = new Map()
  const recursive = new Set()
  const declarations = []

  const limits = (schema, pairs) =>
    pairs
      .filter(([key]) => typeof schema[key] === 'number')
      .map(([key, method]) => `.${method}(${schema[key]})`)
      .join('')

  const objectSchema = (schema, depth) => {
    const properties = isObject(schema.properties) ? Object.entries(schema.properties) : []
    const extra = schema.additionalProperties
    if (properties.length === 0) {
      const patterns = isObject(schema.patternProperties)
        ? Object.values(schema.patternProperties)
        : []
      const values = isObject(extra) ? [extra] : patterns
      const value =
        values.length === 0
          ? 'z.unknown()'
          : values.length === 1
            ? expression(values[0], depth)
            : `z.union([${values.map((s) => expression(s, depth)).join(', ')}])`
      return `z.record(z.string(), ${value})`
    }
    const indent = '  '.repeat(depth + 1)
    const required = new Set(Array.isArray(schema.required) ? schema.required : [])
    const lines = properties.map(([key, value]) => {
      const property = IDENTIFIER.test(key) ? key : quote(key)
      return `${indent}${property}: ${expression(value, depth + 1, !required.has(key))},`
    })
    const tail =
      extra === false
        ? '.strict()'
        : isObject(extra)
          ? `.catchall(${expression(extra, depth)})`
          : ''
    return `z.object({\n${lines.join('\n')}\n${'  '.repeat(depth)}})${tail}`
  }

  const arraySchema = (schema, depth) => {
    const tuple = tupleOf(schema)
    const sizes = limits(schema, [
      ['minItems', 'min'],
      ['maxItems', 'max'],
    ])
    if (!tuple) {
      return `z.array(${'items' in schema ? expression(schema.items, depth) : 'z.unknown()'})${sizes}`
    }
    const items = tuple.fixed.map((item) => expression(item, depth)).join(', ')
    const rest = tuple.rest === false ? '' : `.rest(${expression(tuple.rest, depth)})`
    return `z.tuple([${items}])${rest}`
  }

  const typed = (name, schema, depth) => {
    if (name === 'object') return objectSchema(schema, depth)
    if (name === 'array') return arraySchema(schema, depth)
    if (name === 'string') {
      const pattern =
        typeof schema.pattern === 'string' ? `.regex(new RegExp(${quote(schema.pattern)}))` : ''
      const sizes = limits(schema, [
        ['minLength', 'min'],
        ['maxLength', 'max'],
      ])
      return `z.string()${STRING_FORMATS[schema.format] ?? ''}${sizes}${pattern}`
    }
    if (name === 'number' || name === 'integer') {
      const range = limits(schema, [
        ['minimum', 'min'],
        ['maximum', 'max'],
        ['exclusiveMinimum', 'gt'],
        ['exclusiveMaximum', 'lt'],
        ['multipleOf', 'multipleOf'],
      ])
      return `z.number()${name === 'integer' ? '.int()' : ''}${range}`
    }
    return { boolean: 'z.boolean()', null: 'z.null()' }[name] ?? 'z.unknown()'
  }

  const union = (list) => (list.length === 1 ? list[0] : `z.union([${list.join(', ')}])`)

  const reference = (ref, depth, seen) => {
    const found = seen.includes(ref) ? null : target(ref)
    if (!found) {
      unresolved.add(String(ref))
      return 'z.unknown()'
    }
    if (!found.name) return expression(found.schema, depth, false, [...seen, ref])
    // A schema still being written refers to itself: z.lazy() waits for it.
    if (state.get(found.name) !== 'done') declare(found.name)
    if (state.get(found.name) === 'done') return `${found.name}Schema`
    recursive.add(found.name)
    return `z.lazy(() => ${found.name}Schema)`
  }

  const expression = (value, depth, optional = false, seen = []) => {
    const schema = check(value)
    let out
    let nullable = false
    if (schema === true) out = 'z.unknown()'
    else if (schema === false) out = 'z.never()'
    else if ('$ref' in schema) out = reference(schema.$ref, depth, seen)
    else if ('const' in schema) {
      out =
        isObject(schema.const) || Array.isArray(schema.const)
          ? 'z.unknown()'
          : `z.literal(${jsLiteral(schema.const)})`
    } else if (Array.isArray(schema.enum)) {
      const simple = schema.enum.filter((item) => item === null || typeof item !== 'object')
      if (simple.length === 0) out = 'z.never()'
      else if (simple.every((item) => typeof item === 'string')) {
        out = `z.enum([${simple.map(quote).join(', ')}])`
      } else out = union(simple.map((item) => `z.literal(${jsLiteral(item)})`))
    } else {
      const all = []
      const types = typesOf(schema).filter((name) => name !== 'null')
      nullable = typesOf(schema).includes('null')
      if (types.length > 0) all.push(union(types.map((name) => typed(name, schema, depth))))
      else if (nullable) {
        all.push('z.null()')
        nullable = false
      }
      if (Array.isArray(schema.allOf)) all.push(...schema.allOf.map((s) => expression(s, depth)))
      for (const key of ['anyOf', 'oneOf']) {
        if (Array.isArray(schema[key]) && schema[key].length > 0) {
          all.push(union(schema[key].map((s) => expression(s, depth))))
        }
      }
      out =
        all.length === 0 ? 'z.unknown()' : all.slice(1).reduce((a, b) => `${a}.and(${b})`, all[0])
    }
    if (isObject(schema)) {
      if (nullable || schema.nullable === true) out += '.nullable()'
      // A default already lets the value be left out.
      if ('default' in schema) out += `.default(${jsLiteral(schema.default)})`
      else if (optional) out += '.optional()'
      if (typeof schema.description === 'string') out += `.describe(${quote(schema.description)})`
      return out
    }
    return optional ? `${out}.optional()` : out
  }

  function declare(name) {
    if (state.has(name)) return
    state.set(name, 'writing')
    const code = expression(named.get(name), 0)
    state.set(name, 'done')
    declarations.push({ name, code })
  }
  for (const def of defs) declare(def.name)
  declare(root)

  const blocks = declarations.map(({ name, code }) => {
    // A schema that refers to itself needs a stated type, or TypeScript cannot infer one.
    const annotation = recursive.has(name) ? ': z.ZodTypeAny' : ''
    return `export const ${name}Schema${annotation} = ${code}\nexport type ${name} = z.infer<typeof ${name}Schema>`
  })
  return [unresolvedNote(unresolved).join('\n'), `import { z } from 'zod'`, ...blocks]
    .filter(Boolean)
    .join('\n\n')
}
