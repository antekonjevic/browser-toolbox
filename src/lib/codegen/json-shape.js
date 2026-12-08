// The shape of sample JSON, for the type and schema generators. Shapes:
//   { kind: 'never' }   the items of an empty array: nothing is known
//   { kind: 'null' | 'boolean' | 'integer' | 'number' | 'string' }
//   { kind: 'array', items }
//   { kind: 'object', fields: [{ key, shape, optional }] }
//   { kind: 'union', options }  two or more different kinds
// Any shape but null may carry nullable: true. Arrays merge their items, so
// [{a: 1}, {a: 2, b: null}] has one object shape where b is optional.
import { parseJsonTree } from '#lib/data/json.js'
import { ToolError } from '#toolkit/tool-error.js'

export const ROOT_NAME_FIELD = {
  id: 'rootName',
  type: 'text',
  label: 'Root type name',
  default: 'Root',
}

function infer(node) {
  switch (node.type) {
    case 'object': {
      const shape = { kind: 'object', fields: [] }
      // A repeated key merges into one field.
      for (const member of node.members) {
        const key = member.key.value
        const value = member.value
        const field = shape.fields.find((f) => f.key === key)
        if (field) field.shape = merge(field.shape, infer(value))
        else shape.fields.push({ key, shape: infer(value), optional: false })
      }
      return shape
    }
    case 'array':
      return { kind: 'array', items: node.items.map(infer).reduce(merge, { kind: 'never' }) }
    case 'string':
      return { kind: 'string' }
    case 'number':
      return { kind: /^-?\d+$/.test(node.raw) ? 'integer' : 'number' }
    default:
      return { kind: node.raw === 'null' ? 'null' : 'boolean' }
  }
}

const group = (kind) => (kind === 'integer' ? 'number' : kind)

function mergeSame(a, b) {
  if (a.kind === 'object') {
    const fields = a.fields.map((field) => {
      const other = b.fields.find((f) => f.key === field.key)
      return other
        ? {
            key: field.key,
            shape: merge(field.shape, other.shape),
            optional: field.optional || other.optional,
          }
        : { ...field, optional: true }
    })
    for (const field of b.fields) {
      if (!a.fields.some((f) => f.key === field.key)) fields.push({ ...field, optional: true })
    }
    return { kind: 'object', fields }
  }
  if (a.kind === 'array') return { kind: 'array', items: merge(a.items, b.items) }
  return { kind: a.kind === 'number' || b.kind === 'number' ? 'number' : a.kind }
}

function strip(shape) {
  const copy = { ...shape }
  delete copy.nullable
  return copy
}

export function merge(a, b) {
  if (a.kind === 'never') return b
  if (b.kind === 'never') return a
  if (a.kind === 'null') return b.kind === 'null' ? a : { ...b, nullable: true }
  if (b.kind === 'null') return { ...a, nullable: true }
  const nullable = a.nullable || b.nullable
  const options = []
  for (const option of [a, b].flatMap((s) => (s.kind === 'union' ? s.options : [strip(s)]))) {
    const index = options.findIndex((o) => group(o.kind) === group(option.kind))
    if (index === -1) options.push(option)
    else options[index] = mergeSame(options[index], option)
  }
  const shape = options.length === 1 ? options[0] : { kind: 'union', options }
  return nullable ? { ...shape, nullable: true } : shape
}

/** Reads sample JSON into a shape. */
export function shapeOf(text) {
  return infer(parseJsonTree(text).tree)
}

/** The words of a key: "firstName", "first_name" and "first-name" all give first, name. */
export function words(key) {
  return key
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map((word) => word.toLowerCase())
}

const capital = (word) => word[0].toUpperCase() + word.slice(1)

export const pascalCase = (key) => words(key).map(capital).join('')

export function camelCase(key) {
  const [first = '', ...rest] = words(key)
  return first + rest.map(capital).join('')
}

export const snakeCase = (key) => words(key).join('_')

/** An identifier can't start with a digit: "2fa" becomes "_2fa". */
export const safeStart = (name, fallback) =>
  name === '' ? fallback : /^\d/.test(name) ? `_${name}` : name

/** A guess at the singular of an English plural, for the items of an array. */
export function singular(name) {
  if (/ies$/i.test(name) && name.length > 3) return name.replace(/ies$/i, 'y')
  if (/(s|x|z|ch|sh)es$/i.test(name)) return name.slice(0, -2)
  if (/[^s]s$/i.test(name)) return name.slice(0, -1)
  return `${name}Item`
}

/**
 * Names every object shape and lists them with dependencies first, so the
 * root comes last. Objects with the same fields share one name. When the
 * top level is not an object, its objects are named RootItem, and the
 * generators write Root as an alias. Returns { root, objects, ordered,
 * nameOf(shape) }: objects lists { name, shape } dependencies first, and
 * ordered lists the same in the order they appear, root first.
 */
export function nameShapes(shape, rootName) {
  const root = safeStart(pascalCase(rootName), 'Root')
  const objects = []
  const ordered = []
  const names = new Map()
  const signatures = new Map()
  const used = new Set([root])
  const signature = (s) =>
    JSON.stringify(s, (key, value) => (value?.kind === 'object' ? value.fields : value))
  const unique = (base) => {
    let name = base
    for (let n = 2; used.has(name); n++) name = `${base}${n}`
    used.add(name)
    return name
  }
  const visit = (s, base, fixed) => {
    if (s.kind === 'array') visit(s.items, singular(base))
    else if (s.kind === 'union') s.options.forEach((option) => visit(option, base))
    else if (s.kind === 'object') {
      const sig = signature(s)
      const fresh = !signatures.has(sig)
      const position = ordered.length
      // The name is taken before the fields are visited, so a parent keeps
      // the plain name and a nested object with the same key gets "2".
      if (fresh) signatures.set(sig, fixed ?? unique(base))
      names.set(s, signatures.get(sig))
      for (const field of s.fields) visit(field.shape, safeStart(pascalCase(field.key), 'Field'))
      if (fresh) {
        const entry = { name: signatures.get(sig), shape: s }
        objects.push(entry)
        ordered.splice(position, 0, entry)
      }
    }
  }
  if (shape.kind === 'object') visit(shape, root, root)
  else if (shape.kind === 'array') visit(shape.items, `${root}Item`)
  else visit(shape, `${root}Item`)
  return { root, objects, ordered, nameOf: (s) => names.get(s) }
}

export function requireRootName(rootName) {
  if (!/[A-Za-z]/.test(rootName))
    throw new ToolError('Enter a root type name with at least one letter.')
}
