// Comparing two texts line by line (Myers' algorithm: the fewest lines added and removed).
import { splitLines } from './lines.js'

/** Finds the steps from the end back to the start; `trace` holds the search state before each round. */
function backtrack(trace, rounds, n, m, mid) {
  const steps = []
  let [x, y] = [n, m]
  for (let d = rounds; d > 0; d--) {
    const v = trace[d]
    const k = x - y
    const down = k === -d || (k !== d && v[mid + k - 1] < v[mid + k + 1])
    const previousK = down ? k + 1 : k - 1
    const previousX = v[mid + previousK]
    const previousY = previousX - previousK
    while (x > previousX && y > previousY) {
      steps.push('same')
      x--
      y--
    }
    steps.push(down ? 'added' : 'removed')
    ;[x, y] = [previousX, previousY]
  }
  // The lists start differently (what they share was cut off before), so this is the start.
  return steps.reverse()
}

/**
 * The steps that turn list a into list b, or null when that takes more than
 * `limit` edits. The lists must not start with the same item.
 */
function myers(a, b, limit) {
  const [n, m] = [a.length, b.length]
  const most = Math.min(n + m, limit)
  const mid = most + 1
  // v[mid + k] is how far along a the search has come on diagonal k.
  const v = new Int32Array(2 * most + 3)
  const trace = []
  for (let d = 0; d <= most; d++) {
    trace.push(v.slice())
    for (let k = -d; k <= d; k += 2) {
      const down = k === -d || (k !== d && v[mid + k - 1] < v[mid + k + 1])
      let x = down ? v[mid + k + 1] : v[mid + k - 1] + 1
      let y = x - k
      while (x < n && y < m && a[x] === b[y]) {
        x++
        y++
      }
      v[mid + k] = x
      if (x >= n && y >= m) return backtrack(trace, d, n, m, mid)
    }
  }
  return null
}

/**
 * The shortest list of steps from list a to list b: [{ type, a?, b? }], where
 * type is 'same', 'removed' or 'added' and a and b are positions in the
 * lists. Null when the lists differ in more than `limit` places.
 */
export function diffSequences(a, b, limit = 1000) {
  // What the lists share at both ends needs no searching.
  let start = 0
  while (start < a.length && start < b.length && a[start] === b[start]) start++
  let [endA, endB] = [a.length, b.length]
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA--
    endB--
  }
  const middle = myers(a.slice(start, endA), b.slice(start, endB), limit)
  if (!middle) return null
  const steps = []
  let [i, j] = [0, 0]
  const same = () => steps.push({ type: 'same', a: i++, b: j++ })
  while (i < start) same()
  for (const type of middle) {
    if (type === 'same') same()
    else if (type === 'removed') steps.push({ type, a: i++ })
    else steps.push({ type, b: j++ })
  }
  while (i < a.length) same()
  return steps
}

const TOKEN = /\s+|[\p{L}\p{N}_]+|[^\s\p{L}\p{N}_]/gu
// Lines longer than this are compared as a whole.
const LONGEST_LINE = 2000
// How many new lines an old line is compared with to find its match.
const NEARBY = 5

/** Joins neighbours that are alike: [{ text, changed }]. */
function merged(parts) {
  const result = []
  for (const part of parts) {
    const last = result.at(-1)
    if (last && last.changed === part.changed) last.text += part.text
    else result.push({ ...part })
  }
  return result
}

/**
 * The words that differ between a removed line and the line that replaced
 * it: [parts of the old line, parts of the new line], each [{ text, changed }].
 * Nothing when the lines share no word, so that unrelated lines stay plain.
 */
export function diffWords(before, after) {
  if (before.length > LONGEST_LINE || after.length > LONGEST_LINE) return undefined
  const [a, b] = [before.match(TOKEN) ?? [], after.match(TOKEN) ?? []]
  const steps = diffSequences(a, b, 200)
  if (!steps?.some((step) => step.type === 'same' && a[step.a].trim() !== '')) return undefined
  const side = (kept, tokens, index) =>
    merged(
      steps
        .filter((step) => step.type === 'same' || step.type === kept)
        .map((step) => ({ text: tokens[step[index]], changed: step.type === kept })),
    )
  return [side('removed', a, 'a'), side('added', b, 'b')]
}

/**
 * Two texts compared line by line: rows of { type, text, left?, right?, parts? }
 * with line numbers in both texts, and for a changed line the words that
 * differ. `approximate` is true when the texts differ too much to line up.
 */
export function diffLines(first, second, { ignoreCase = false, ignoreSpace = false } = {}) {
  const [a, b] = [splitLines(first), splitLines(second)]
  const key = (line) => {
    const text = ignoreSpace ? line.trim().replace(/\s+/g, ' ') : line
    return ignoreCase ? text.toLowerCase() : text
  }
  const exact = diffSequences(a.map(key), b.map(key))
  // Texts with too little in common: all of the first is removed, all of the second added.
  const steps = exact ?? [
    ...a.map((_, i) => ({ type: 'removed', a: i })),
    ...b.map((_, j) => ({ type: 'added', b: j })),
  ]
  const rows = steps.map((step) => ({
    type: step.type,
    text: step.type === 'added' ? b[step.b] : a[step.a],
    ...(step.a !== undefined && { left: step.a + 1 }),
    ...(step.b !== undefined && { right: step.b + 1 }),
  }))
  // A run of removed lines followed by added lines: each old line is matched, in
  // order, with the next new line it shares words with.
  for (let i = 0; i < rows.length; i++) {
    if (rows[i].type !== 'removed') continue
    let added = i
    while (rows[added]?.type === 'removed') added++
    let end = added
    while (rows[end]?.type === 'added') end++
    let next = added
    for (let old = i; old < added; old++) {
      for (let fresh = next; fresh < Math.min(end, next + NEARBY); fresh++) {
        const parts = diffWords(rows[old].text, rows[fresh].text)
        if (!parts) continue
        ;[rows[old].parts, rows[fresh].parts] = parts
        next = fresh + 1
        break
      }
    }
    i = end - 1
  }
  return { rows, approximate: exact === null }
}

const CONTEXT = 3
const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`

/**
 * The rows with long unchanged stretches folded: only `CONTEXT` lines stay
 * around each change, and a { type: 'gap', count } row stands for the rest.
 */
export function foldUnchanged(rows) {
  const keep = new Array(rows.length).fill(false)
  rows.forEach((row, i) => {
    if (row.type === 'same') return
    for (let j = Math.max(0, i - CONTEXT); j <= Math.min(rows.length - 1, i + CONTEXT); j++) {
      keep[j] = true
    }
  })
  const result = []
  rows.forEach((row, i) => {
    if (keep[i]) result.push(row)
    else if (result.at(-1)?.type === 'gap') result.at(-1).count++
    else result.push({ type: 'gap', count: 1 })
  })
  return result
}

const SIGNS = { same: ' ', removed: '-', added: '+' }

/**
 * Two texts compared line by line, with all that a page shows of it: the
 * counts of lines, a sentence that sums them up, the rows (folded with
 * `changesOnly`) and the comparison as text, in the notation of diff and Git.
 */
export function compareTexts(first, second, { ignoreCase, ignoreSpace, changesOnly } = {}) {
  const { rows, approximate } = diffLines(first, second, { ignoreCase, ignoreSpace })
  const count = (type) => rows.filter((row) => row.type === type).length
  const [added, removed] = [count('added'), count('removed')]
  const identical = added === 0 && removed === 0
  return {
    added,
    removed,
    unchanged: count('same'),
    summary: identical
      ? 'The two texts are the same.'
      : `${plural(removed, 'line')} removed, ${plural(added, 'line')} added, ${plural(count('same'), 'line')} unchanged.`,
    approximate,
    rows: changesOnly && !identical ? foldUnchanged(rows) : rows,
    text: identical ? '' : rows.map((row) => `${SIGNS[row.type]} ${row.text}`).join('\n'),
  }
}
