// JSON Schema as an OpenAPI 3.0 document. OpenAPI 3.0 uses an older, smaller
// dialect: no "null" type (nullable instead), no const, no tuples, and
// reusable schemas live under components/schemas.
import { writeYaml } from '#lib/data/yaml-format.js'
import { ToolError } from '#toolkit/tool-error.js'
import { readSchema } from './json-schema.js'

export const OPENAPI_FORMAT_FIELD = {
  id: 'format',
  type: 'segmented',
  label: 'Output',
  default: 'yaml',
  data: [
    { value: 'yaml', label: 'YAML' },
    { value: 'json', label: 'JSON' },
  ],
}

const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value)

// Keywords that only say what the document is.
const DROPPED = new Set([
  '$schema',
  '$id',
  '$anchor',
  '$comment',
  '$vocabulary',
  '$defs',
  'definitions',
])
// Keywords OpenAPI 3.0 has no place for; they are kept as x- extensions.
const EXTENSIONS = new Set([
  'if',
  'then',
  'else',
  'dependentSchemas',
  'dependentRequired',
  'dependencies',
  'propertyNames',
  'patternProperties',
  'contains',
  'minContains',
  'maxContains',
  'unevaluatedProperties',
  'unevaluatedItems',
  'contentEncoding',
  'contentMediaType',
  '$dynamicRef',
  '$dynamicAnchor',
])

/** A name OpenAPI allows as a key in components. */
const componentName = (name) => name.replace(/[^A-Za-z0-9._-]/g, '_')

export function schemaToOpenApi(text, { rootName = 'Root', format = 'yaml' } = {}) {
  const { schema: rootSchema, root, defs } = readSchema(text, rootName)
  const names = new Map(defs.map((def) => [`#/${def.group}/${def.key}`, componentName(def.key)]))
  // The root takes its name first; a definition with the same name gives way.
  const taken = new Set([root])
  for (const [ref, name] of names) {
    let unique = name
    for (let n = 2; taken.has(unique); n++) unique = `${name}${n}`
    taken.add(unique)
    names.set(ref, unique)
  }

  const reference = (ref) => {
    if (ref === '#' || ref === '#/') return `#/components/schemas/${root}`
    const decoded = typeof ref === 'string' ? ref.replace(/~1/g, '/').replace(/~0/g, '~') : ref
    return names.has(decoded) ? `#/components/schemas/${names.get(decoded)}` : ref
  }

  const convert = (value) => {
    if (value === true) return {}
    if (value === false) return { not: {} }
    if (!isObject(value)) {
      throw new ToolError(
        `Every schema must be an object, true or false, but one is ${JSON.stringify(value)}.`,
      )
    }
    const out = {}
    let nullable = false
    for (const [key, item] of Object.entries(value)) {
      if (DROPPED.has(key)) continue
      if (EXTENSIONS.has(key)) out[`x-${key}`] = item
      else if (key === '$ref') out.$ref = reference(item)
      else if (key === 'type') {
        const types = [item].flat().filter((name) => name !== 'null')
        nullable ||= [item].flat().includes('null')
        if (types.length === 1) out.type = types[0]
        else if (types.length > 1)
          out.anyOf = [...(out.anyOf ?? []), ...types.map((type) => ({ type }))]
      } else if (key === 'const') out.enum = [item]
      else if (key === 'examples') {
        if (Array.isArray(item) && item.length > 0) out.example = item[0]
      } else if (key === 'exclusiveMinimum' || key === 'exclusiveMaximum') {
        // A number in newer drafts; a flag next to minimum or maximum in OpenAPI 3.0.
        if (typeof item === 'number') {
          out[key === 'exclusiveMinimum' ? 'minimum' : 'maximum'] = item
          out[key] = true
        } else out[key] = item
      } else if (key === 'properties') {
        out.properties = Object.fromEntries(
          Object.entries(isObject(item) ? item : {}).map(([name, s]) => [name, convert(s)]),
        )
      } else if (key === 'additionalProperties' || key === 'not') {
        out[key] = typeof item === 'boolean' && key !== 'not' ? item : convert(item)
      } else if (key === 'items' && !Array.isArray(item) && !('prefixItems' in value)) {
        out.items = convert(item)
      } else if (key === 'prefixItems' || key === 'items' || key === 'additionalItems') {
        // Tuples are handled below, all at once.
      } else if (key === 'allOf' || key === 'anyOf' || key === 'oneOf') {
        const members = Array.isArray(item) ? item : []
        const kept = members.filter((s) => !(isObject(s) && s.type === 'null'))
        if (kept.length < members.length) nullable = true
        if (kept.length > 0) out[key] = [...(out[key] ?? []), ...kept.map(convert)]
      } else out[key] = item
    }
    const fixed = Array.isArray(value.prefixItems)
      ? value.prefixItems
      : Array.isArray(value.items)
        ? value.items
        : null
    if (fixed) {
      // OpenAPI 3.0 cannot say which item goes where, only what an item may be.
      const rest = Array.isArray(value.prefixItems) ? value.items : value.additionalItems
      const seen = new Set()
      const options = [...fixed, ...(isObject(rest) ? [rest] : [])]
        .map(convert)
        .filter((option) => {
          const key = JSON.stringify(option)
          return !seen.has(key) && seen.add(key)
        })
      out.type = 'array'
      out.items = options.length === 1 ? options[0] : { anyOf: options }
      out.minItems ??= fixed.length
      if (rest === false) out.maxItems ??= fixed.length
    }
    if (nullable) {
      out.nullable = true
      // "null" was the only type: the value can be nothing else.
      if (value.type === 'null') out.enum = [null]
    }
    // OpenAPI 3.0 ignores what stands next to a $ref, so the rest moves into allOf.
    if ('$ref' in out && Object.keys(out).length > 1) {
      const { $ref, ...others } = out
      return { allOf: [{ $ref }], ...others }
    }
    return out
  }

  const schemas = { [root]: convert(rootSchema) }
  for (const def of defs) schemas[names.get(`#/${def.group}/${def.key}`)] = convert(def.schema)
  const document = {
    openapi: '3.0.3',
    info: {
      title: typeof rootSchema.title === 'string' ? rootSchema.title : root,
      version: '1.0.0',
    },
    paths: {},
    components: { schemas },
  }
  return format === 'json' ? JSON.stringify(document, null, 2) : writeYaml(document)
}
