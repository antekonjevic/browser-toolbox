// Operations on JSON trees (see json.js): describing, sorting keys,
// flattening and unflattening. Leaves keep their original text throughout.
import { jsonKey } from './json.js'
import { ToolError } from '#toolkit/tool-error.js'

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`

/** "an object with 3 keys", "an array with 1 item", "a string", "true". */
export function describeTree(node) {
  if (node.type === 'object') return `an object with ${plural(node.members.length, 'key')}`
  if (node.type === 'array') return `an array with ${plural(node.items.length, 'item')}`
  if (node.type === 'literal') return node.raw
  return `a ${node.type}`
}

/** How deep containers nest (a leaf is 0) and how many values there are in all. */
export function treeStats(node) {
  const children =
    node.type === 'object' ? node.members.map((member) => member.value) : (node.items ?? [])
  const stats = children.map(treeStats)
  return {
    depth: node.items || node.members ? 1 + Math.max(0, ...stats.map((s) => s.depth)) : 0,
    values: 1 + stats.reduce((sum, s) => sum + s.values, 0),
  }
}

const byCodePoint = (a, b) => (a < b ? -1 : a > b ? 1 : 0)

/** Sorts object keys by code point, A to Z or Z to A; nested objects too when `deep`. */
export function sortTree(node, { descending = false, deep = true } = {}) {
  const sort = (current, top) => {
    if (!deep && !top) return current
    if (current.type === 'array') {
      return { ...current, items: current.items.map((item) => sort(item, false)) }
    }
    if (current.type !== 'object') return current
    const members = current.members.map((member) => ({
      ...member,
      value: sort(member.value, false),
    }))
    members.sort((a, b) => byCodePoint(a.key.value, b.key.value) * (descending ? -1 : 1))
    return { ...current, members }
  }
  return sort(node, true)
}

export const SEPARATOR_FIELD = {
  id: 'separator',
  type: 'segmented',
  label: 'Separator',
  default: '.',
  data: [
    { value: '.', label: 'a.b' },
    { value: '/', label: 'a/b' },
    { value: '_', label: 'a_b' },
  ],
}

export const ARRAYS_FIELD = {
  id: 'arrays',
  type: 'segmented',
  label: 'Array items',
  default: 'dot',
  data: [
    { value: 'dot', label: 'list.0' },
    { value: 'brackets', label: 'list[0]' },
  ],
}

/**
 * Turns nested objects and arrays into one object of paths: {"a": {"b": 1}}
 * becomes {"a.b": 1}. Empty objects and arrays stay as values.
 */
export function flattenTree(node, { separator = '.', arrays = 'dot' } = {}) {
  if (node.type !== 'object' && node.type !== 'array') {
    throw new ToolError(
      `Only an object or an array can be flattened; this is ${describeTree(node)}.`,
    )
  }
  const members = []
  const seen = new Set()
  if ((node.members ?? node.items).length === 0) return { type: 'object', members }
  const walk = (current, path) => {
    const children =
      current.type === 'object'
        ? current.members.map(({ key, value }) => [
            path === '' ? key.value : path + separator + key.value,
            value,
          ])
        : current.type === 'array'
          ? current.items.map((item, index) => [
              arrays === 'brackets'
                ? `${path}[${index}]`
                : path === ''
                  ? String(index)
                  : path + separator + index,
              item,
            ])
          : null
    if (children && children.length > 0) {
      for (const [childPath, child] of children) walk(child, childPath)
      return
    }
    if (seen.has(path)) throw new ToolError(`Two values flatten to the same key, “${path}”.`)
    seen.add(path)
    members.push({ key: jsonKey(path), value: current })
  }
  walk(node, '')
  return { type: 'object', members }
}

/** Splits a flat key into segments: "a.list[0]" → a, list, 0. `index` marks array positions. */
function splitKey(key, separator, arrays) {
  const segments = []
  for (const part of key.split(separator)) {
    if (arrays !== 'brackets') {
      segments.push({ name: part, index: /^(0|[1-9]\d*)$/.test(part) })
      continue
    }
    const [, name, indexes] = /^(.*?)((?:\[\d+\])*)$/.exec(part)
    if (name !== '' || indexes === '') segments.push({ name, index: false })
    for (const [, digits] of indexes.matchAll(/\[(\d+)\]/g))
      segments.push({ name: digits, index: true })
  }
  return segments
}

/** Turns {"a.b": 1} back into {"a": {"b": 1}}. Indexes 0 to n−1 become arrays. */
export function unflattenTree(node, { separator = '.', arrays = 'dot' } = {}) {
  if (node.type !== 'object') {
    throw new ToolError(
      `Only an object of paths can be unflattened; this is ${describeTree(node)}.`,
    )
  }
  // Each entry remembers the first key that reached it, for messages.
  const root = { children: new Map() }
  for (const { key, value } of node.members) {
    let current = root
    for (const segment of splitKey(key.value, separator, arrays)) {
      if (current.value) {
        throw new ToolError(`“${current.key}” has a value, so “${key.value}” cannot go inside it.`)
      }
      if (!current.children.has(segment.name)) {
        current.children.set(segment.name, {
          children: new Map(),
          index: segment.index,
          key: key.value,
        })
      }
      current = current.children.get(segment.name)
    }
    if (current.value) throw new ToolError(`“${current.key}” and “${key.value}” are the same path.`)
    if (current.children.size > 0) {
      throw new ToolError(`“${key.value}” has a value, so “${current.key}” cannot go inside it.`)
    }
    current.value = value
    current.key = key.value
  }
  const build = (entry) => {
    if (entry.value) return entry.value
    const children = [...entry.children]
    const isArray =
      children.length > 0 &&
      children.every(([name, child], position) => child.index && name === String(position))
    return isArray
      ? { type: 'array', items: children.map(([, child]) => build(child)) }
      : {
          type: 'object',
          members: children.map(([name, child]) => ({ key: jsonKey(name), value: build(child) })),
        }
  }
  return build(root)
}
