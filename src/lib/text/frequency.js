// Counting how often things occur, and writing the counts as a table.

export const ORDER_FIELD = {
  id: 'order',
  type: 'select',
  label: 'Order',
  data: [
    { value: 'count', label: 'Most frequent first' },
    { value: 'name', label: 'A to Z' },
  ],
  default: 'count',
}

export const FORMAT_FIELD = {
  id: 'format',
  type: 'select',
  label: 'Format',
  data: [
    { value: 'text', label: 'Text' },
    { value: 'tsv', label: 'Tab-separated, for a spreadsheet' },
  ],
  default: 'text',
}

export const PERCENT_FIELD = {
  id: 'percent',
  type: 'switch',
  label: 'Show the share of the total',
  default: false,
}

/** How often each item occurs, in the order of first appearance. */
export function tally(items) {
  const counts = new Map()
  for (const item of items) counts.set(item, (counts.get(item) ?? 0) + 1)
  return counts
}

const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' })

/** [item, count] pairs: the most frequent first (ties in order of appearance), or A to Z. */
export function ranked(counts, order = 'count') {
  const entries = [...counts]
  return order === 'name'
    ? entries.sort((a, b) => collator.compare(a[0], b[0]))
    : entries.sort((a, b) => b[1] - a[1])
}

/** The counts as lines: "the: 12 (4.8%)", or tab-separated for a spreadsheet. */
export function frequencyTable(counts, { order, format, percent }) {
  let total = 0
  for (const count of counts.values()) total += count
  return ranked(counts, order)
    .map(([item, count]) => {
      const share = `${((count / total) * 100).toFixed(1)}%`
      if (format === 'tsv') return [item, count, ...(percent ? [share] : [])].join('\t')
      return `${item}: ${count}${percent ? ` (${share})` : ''}`
    })
    .join('\n')
}
