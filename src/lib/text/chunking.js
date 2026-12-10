// Cutting a text into chunks of a given size, the way it is done before
// texts are indexed for retrieval: at fixed places, or where the text itself
// has a break, with an overlap between one chunk and the next.
import { ToolError } from '#toolkit/tool-error.js'

export const MOST_TEXT = 200_000

// What each way of cutting tries, in order: a piece that is still too large
// is cut again at the next, smaller kind of break.
const BREAKS = {
  fixed: ['character'],
  words: ['word', 'character'],
  sentences: ['sentence', 'word', 'character'],
  paragraphs: ['paragraph', 'line', 'sentence', 'word', 'character'],
}

const isSpace = (char) => /\s/.test(char)

/** Where pieces start when a range is cut at every match of a pattern: after the match. */
const after = (pattern) => (text, from, to) =>
  [...text.slice(from, to).matchAll(pattern)].map((match) => from + match.index + match[0].length)

const CUTTERS = {
  // An empty line, with whatever white space is around it.
  paragraph: after(/\n[^\S\n]*\n\s*/g),
  line: after(/\n\s*/g),
  sentence(text, from, to) {
    const segmenter = new Intl.Segmenter('en', { granularity: 'sentence' })
    return [...segmenter.segment(text.slice(from, to))].map((part) => from + part.index)
  },
  word: after(/\s+/g),
  // Before every character that is not white space; a pair of surrogates stays whole.
  character(text, from, to) {
    const cuts = []
    for (let at = from; at < to; at += text.codePointAt(at) > 0xffff ? 2 : 1) {
      if (!isSpace(text[at])) cuts.push(at)
    }
    return cuts
  },
}

/**
 * Measures any stretch of a text without the white space at its ends, in
 * characters (code points) or in words, in constant time.
 */
function ruler(text, unit) {
  const length = text.length
  // nextInk[k]: the first place at or after k that is not white space.
  const nextInk = new Int32Array(length + 1)
  // lastInk[k]: the place after the last character before k that is not white space.
  const lastInk = new Int32Array(length + 1)
  // counted[k]: the characters, or the starts of words, before k.
  const counted = new Int32Array(length + 1)
  const space = new Uint8Array(length)
  for (let at = 0; at < length; at++) space[at] = isSpace(text[at]) ? 1 : 0
  nextInk[length] = length
  for (let at = length - 1; at >= 0; at--) nextInk[at] = space[at] ? nextInk[at + 1] : at
  for (let at = 0; at < length; at++) {
    lastInk[at + 1] = space[at] ? lastInk[at] : at + 1
    const code = text.charCodeAt(at)
    const counts =
      unit === 'words'
        ? !space[at] && (at === 0 || space[at - 1] === 1)
        : // The second half of a pair of surrogates is no character of its own.
          !(code >= 0xdc00 && code <= 0xdfff && at > 0 && text.codePointAt(at - 1) > 0xffff)
    counted[at + 1] = counted[at] + (counts ? 1 : 0)
  }
  return {
    start: (from) => nextInk[from],
    end: (to) => lastInk[to],
    size(from, to) {
      const [start, end] = [nextInk[from], lastInk[to]]
      return end > start ? counted[end] - counted[start] : 0
    },
  }
}

/**
 * A text cut into chunks: [{ start, end, size }], places in the text and the
 * size in `unit` ('characters' or 'words'), none larger than `size` unless one
 * word alone is. `method` says where a cut may fall: 'fixed' (anywhere),
 * 'words', 'sentences' or 'paragraphs' (then lines, sentences, words: the
 * recursive way). The text is cut at the first kind of break; pieces in a row
 * that fit together make one chunk, and a piece that is too large on its own
 * is cut at the next, smaller kind of break. Within such a row, a chunk starts
 * with the last pieces of the chunk before it, as many as fit in `overlap`.
 * White space at the ends of a chunk is not part of it and is not counted.
 */
export function chunkText(text, { method, unit, size, overlap }) {
  if (text.length > MOST_TEXT) {
    throw new ToolError(
      `This text is longer than ${MOST_TEXT.toLocaleString('en-US')} characters. Cut a part of it to see how it is chunked.`,
    )
  }
  if (overlap >= size) {
    throw new ToolError(
      'The overlap must be smaller than the chunk size, or the chunks would never move on.',
    )
  }
  const rule = ruler(text, unit)
  // Measured in words, the smallest piece is a word.
  const kinds = BREAKS[method].filter((kind) => kind !== 'character' || unit === 'characters')
  const breaks = kinds.length > 0 ? kinds : ['word']
  const chunks = []
  const add = (from, to) =>
    chunks.push({ start: rule.start(from), end: rule.end(to), size: rule.size(from, to) })

  /** Makes chunks of pieces in a row, given by where each starts; the last one ends at `to`. */
  function join(starts, to) {
    if (starts.length === 0) return
    const edge = (index) => (index < starts.length ? starts[index] : to)
    const span = (first, last) => rule.size(starts[first], edge(last + 1))
    let first = 0
    for (let piece = 1; piece < starts.length; piece++) {
      if (span(first, piece) <= size) continue
      add(starts[first], starts[piece])
      // The next chunk keeps the end of this one: what fits in the overlap and still leaves room for the new piece.
      while (first < piece && (span(first, piece - 1) > overlap || span(first, piece) > size)) {
        first++
      }
    }
    add(starts[first], to)
  }

  function cut(from, to, depth) {
    // White space alone is no piece: a cut with nothing else before or after it is left out.
    const cuts = []
    for (const at of CUTTERS[breaks[depth]](text, from, to)) {
      if (rule.start(cuts.at(-1) ?? from) < at && rule.start(at) < to) cuts.push(at)
    }
    let row = []
    let start = from
    for (const end of [...cuts, to]) {
      if (depth + 1 < breaks.length && rule.size(start, end) > size) {
        join(row, start)
        row = []
        cut(start, end, depth + 1)
      } else {
        row.push(start)
      }
      start = end
    }
    join(row, to)
  }

  if (rule.size(0, text.length) > 0) cut(0, text.length, 0)
  return chunks
}

/**
 * The text in stretches that belong to the same chunks: [{ text, chunks }],
 * where `chunks` lists the numbers (from 1) of the chunks a stretch is in:
 * none between two chunks, two or more where chunks overlap.
 */
export function chunkParts(text, chunks) {
  const edges = [...new Set([0, text.length, ...chunks.flatMap(({ start, end }) => [start, end])])]
  edges.sort((a, b) => a - b)
  const parts = []
  // Chunks start and end one after the other, so the ones over a stretch are
  // a run of them: from the first that has not ended to the last that has started.
  let first = 0
  for (let i = 0; i + 1 < edges.length; i++) {
    const from = edges[i]
    while (first < chunks.length && chunks[first].end <= from) first++
    const over = []
    for (let at = first; at < chunks.length && chunks[at].start <= from; at++) over.push(at + 1)
    parts.push({ text: text.slice(from, edges[i + 1]), chunks: over })
  }
  return parts
}
