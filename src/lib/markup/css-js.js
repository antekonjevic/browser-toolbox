// A style sheet as a JavaScript object, for CSS-in-JS libraries: selectors
// and at-rules become keys, declarations become camelCase properties.
import { cssTree } from './css.js'
import { jsKey, jsValue, styleKey, styleValue } from './style-object.js'

/**
 * Entries in source order: comments, properties and nested objects. A key
 * that comes again joins the first one, because an object holds each key
 * once: a repeated property keeps every value as a list of fallbacks, and a
 * repeated selector adds to the same object.
 */
function collect(items, entries = []) {
  const find = (key, kind) => entries.find((entry) => entry.key === key && entry.kind === kind)
  const addValue = (key, value) => {
    const existing = find(key, 'value')
    if (existing) existing.values.push(value)
    else entries.push({ kind: 'value', key, values: [value] })
  }
  for (const item of items) {
    if (item.type === 'comment') entries.push({ kind: 'comment', text: item.value })
    else if (item.type === 'declaration') {
      addValue(styleKey(item.property), styleValue(item.property, item.value))
    } else if (item.type === 'statement') {
      const [, name, rest] = /^(@[\w-]+)\s*([\s\S]*)$/.exec(item.text)
      addValue(name, rest)
    } else {
      const existing = find(item.head, 'object')
      if (existing) collect(item.children, existing.entries)
      else entries.push({ kind: 'object', key: item.head, entries: collect(item.children) })
    }
  }
  return entries
}

function write(entries, depth) {
  const indent = '  '.repeat(depth)
  return entries.map((entry) => {
    if (entry.kind === 'comment') return indent + entry.text
    if (entry.kind === 'object') {
      const body = write(entry.entries, depth + 1)
      return `${indent}${jsKey(entry.key)}: {${body.length ? `\n${body.join('\n')}\n${indent}` : ''}},`
    }
    const values = entry.values.map(jsValue)
    return `${indent}${jsKey(entry.key)}: ${values.length > 1 ? `[${values.join(', ')}]` : values[0]},`
  })
}

export function cssToJs(text) {
  return `const styles = {\n${write(collect(cssTree(text)), 1).join('\n')}\n}`
}
