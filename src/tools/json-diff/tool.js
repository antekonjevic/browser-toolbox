// Differences between two JSON documents, as a readable list and as a JSON
// Patch (RFC 6902). Arrays are compared position by position.
import { readJson } from '../../lib/json.js'
import { ToolError } from '../../lib/tool-error.js'

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)

/** Changes from `a` to `b`: { op: 'add' | 'remove' | 'replace', path: [keys], before?, after? }. */
export function diffJson(a, b, path = []) {
  if (isObject(a) && isObject(b)) {
    const changes = []
    for (const key of Object.keys(a)) {
      if (Object.hasOwn(b, key)) changes.push(...diffJson(a[key], b[key], [...path, key]))
      else changes.push({ op: 'remove', path: [...path, key], before: a[key] })
    }
    for (const key of Object.keys(b)) {
      if (!Object.hasOwn(a, key)) changes.push({ op: 'add', path: [...path, key], after: b[key] })
    }
    return changes
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    const changes = []
    const common = Math.min(a.length, b.length)
    for (let i = 0; i < common; i++) changes.push(...diffJson(a[i], b[i], [...path, i]))
    for (let i = common; i < b.length; i++)
      changes.push({ op: 'add', path: [...path, i], after: b[i] })
    // From the end, so each index is still right when it is removed.
    for (let i = a.length - 1; i >= common; i--) {
      changes.push({ op: 'remove', path: [...path, i], before: a[i] })
    }
    return changes
  }
  if (JSON.stringify(a) === JSON.stringify(b)) return []
  return [{ op: 'replace', path, before: a, after: b }]
}

/** $.name, $.list[0], $["odd key"]: the path in JSONPath's shorthand. */
export function pathText(path) {
  return path.reduce(
    (out, key) =>
      typeof key === 'number'
        ? `${out}[${key}]`
        : /^[A-Za-z_][A-Za-z0-9_]*$/.test(key)
          ? `${out}.${key}`
          : `${out}[${JSON.stringify(key)}]`,
    '$',
  )
}

/** /name/list/0: the path as a JSON Pointer (RFC 6901). */
export const pointer = (path) =>
  path.map((key) => `/${String(key).replace(/~/g, '~0').replace(/\//g, '~1')}`).join('')

const MAX_VALUE = 80

/** A value on one line, shortened when long. */
export function short(value) {
  const text = JSON.stringify(value)
  return text.length > MAX_VALUE ? `${text.slice(0, MAX_VALUE - 1)}…` : text
}

const SIGNS = { add: '+', remove: '-', replace: '~' }

export function summary(changes) {
  if (changes.length === 0) return 'No differences: the two documents are equal.'
  const count = (op) => changes.filter((change) => change.op === op).length
  const n = changes.length
  return `${n} ${n === 1 ? 'difference' : 'differences'}: ${count('add')} added, ${count('remove')} removed, ${count('replace')} changed.`
}

export function report(changes) {
  const lines = changes.map((change) => {
    const where = `${SIGNS[change.op]} ${pathText(change.path)}`
    if (change.op === 'add') return `${where}: ${short(change.after)}`
    if (change.op === 'remove') return `${where}: ${short(change.before)}`
    return `${where}: ${short(change.before)} → ${short(change.after)}`
  })
  return [summary(changes), ...(lines.length ? ['', ...lines] : [])].join('\n')
}

export function jsonPatch(changes) {
  const ops = changes.map(({ op, path, after }) =>
    op === 'remove' ? { op, path: pointer(path) } : { op, path: pointer(path), value: after },
  )
  return JSON.stringify(ops, null, 2)
}

/** Reads both sides, naming the side in any error. */
export function compare(left, right) {
  return diffJson(readSide(left, 'Original'), readSide(right, 'Changed'))
}

function readSide(text, side) {
  try {
    return readJson(text)
  } catch (error) {
    throw new ToolError(`${side} JSON: ${error.message}`)
  }
}

export const SAMPLE = [
  '{\n  "name": "Ada",\n  "age": 36,\n  "languages": ["en", "fr"],\n  "address": {"city": "London"}\n}',
  '{\n  "name": "Ada Lovelace",\n  "languages": ["en", "fr", "it"],\n  "address": {"city": "London", "zip": "W1"}\n}',
]
