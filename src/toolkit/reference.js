// Looking things up in a reference table (ReferenceTool).

const plain = (text) => String(text).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/**
 * The entries of a reference tool that have every word of the query, in any
 * column, in their group name or in their `keywords`. An empty query keeps
 * them all.
 */
export function filterEntries({ entries, columns }, query) {
  const words = plain(query).split(/\s+/).filter(Boolean)
  if (words.length === 0) return entries
  return entries.filter((entry) => {
    const text = plain(
      [...columns.map((column) => entry[column.id]), entry.group, entry.keywords]
        .filter((part) => part !== undefined)
        .join('\n'),
    )
    return words.every((word) => text.includes(word))
  })
}

/** "All 63 status codes", or "5 of 63 status codes". */
export function countLabel(shown, total, noun) {
  return shown === total ? `All ${total} ${noun}` : `${shown} of ${total} ${noun}`
}
