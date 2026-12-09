// Two lists compared as sets: what the list tools share.
import { listItems } from './lists.js'

/** The fields of a tool that combines two lists. */
export const LIST_FIELDS = [
  {
    id: 'first',
    type: 'textarea',
    label: 'First list, one item per line',
    default: '',
    rows: 8,
    wide: false,
  },
  {
    id: 'second',
    type: 'textarea',
    label: 'Second list, one item per line',
    default: '',
    rows: 8,
    wide: false,
  },
  {
    id: 'ignoreCase',
    type: 'switch',
    label: 'Treat capitals and small letters as the same',
    default: false,
  },
  { id: 'sort', type: 'switch', label: 'Sort the result A to Z', default: false },
]

const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' })

/** Which items each kind keeps, given whether an item is in the first and the second list. */
const KEEPS = {
  union: () => true,
  intersection: (inFirst, inSecond) => inFirst && inSecond,
  difference: (inFirst, inSecond) => inFirst && !inSecond,
  symmetric: (inFirst, inSecond) => inFirst !== inSecond,
}

/**
 * The items of two lists combined as sets, one per line. Items keep the order
 * and spelling of their first appearance; repeats are left out.
 */
export function combineLists(kind, { first, second, ignoreCase, sort }) {
  const key = (item) => (ignoreCase ? item.toLowerCase() : item)
  const [a, b] = [listItems(first), listItems(second)]
  const [inA, inB] = [new Set(a.map(key)), new Set(b.map(key))]
  const seen = new Set()
  const result = [...a, ...b].filter((item) => {
    const id = key(item)
    if (seen.has(id) || !KEEPS[kind](inA.has(id), inB.has(id))) return false
    seen.add(id)
    return true
  })
  return (sort ? result.sort(collator.compare) : result).join('\n')
}
