/**
 * Cuts a text into parts for the Highlights view. `found` is [{ from, to, mark }] in
 * reading order, without overlaps.
 */
export function markParts(text, found) {
  const parts = []
  let last = 0
  for (const { from, to, mark } of found) {
    if (from > last) parts.push({ text: text.slice(last, from) })
    parts.push({ text: text.slice(from, to), mark })
    last = to
  }
  if (last < text.length) parts.push({ text: text.slice(last) })
  return parts
}
