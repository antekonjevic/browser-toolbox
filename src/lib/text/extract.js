// What the extractor tools share: the list of things found in a text.
import { ToolError } from '#toolkit/tool-error.js'

export const UNIQUE_FIELD = {
  id: 'unique',
  type: 'switch',
  label: 'Leave out repeats',
  default: true,
}

export const SORT_FIELD = { id: 'sort', type: 'switch', label: 'Sort A to Z', default: false }

const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' })

/**
 * The found items in the order asked for. `nothing` is the message when there
 * are none; `key` says which items count as the same one.
 */
export function foundList(items, { unique, sort }, nothing, key = (item) => item.toLowerCase()) {
  if (items.length === 0) throw new ToolError(nothing)
  let list = items
  if (unique) {
    const seen = new Set()
    list = items.filter((item) => {
      const id = key(item)
      if (seen.has(id)) return false
      seen.add(id)
      return true
    })
  }
  return sort ? [...list].sort(collator.compare) : list
}
