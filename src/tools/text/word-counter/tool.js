// Counts use Intl.Segmenter, so "café", "👍🏽" and text without spaces
// (Chinese, Japanese, Thai) are counted the way people read them.

// A common estimate for silent reading of English prose.
export const WORDS_PER_MINUTE = 238

function countLines(text) {
  if (text === '') return 0
  const lines = text.split(/\r\n|\r|\n/)
  // A line break at the very end closes the last line; it does not start a new one.
  return lines.at(-1) === '' ? lines.length - 1 : lines.length
}

export function countText(text) {
  const words = [...new Intl.Segmenter('en', { granularity: 'word' }).segment(text)].filter(
    (segment) => segment.isWordLike,
  ).length
  const graphemes = [...new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(text)].map(
    (segment) => segment.segment,
  )
  const sentences = [...new Intl.Segmenter('en', { granularity: 'sentence' }).segment(text)].filter(
    (segment) => /[\p{L}\p{N}]/u.test(segment.segment),
  ).length
  return {
    words,
    characters: graphemes.length,
    charactersWithoutSpaces: graphemes.filter((char) => !/^\s+$/u.test(char)).length,
    sentences,
    lines: countLines(text),
    readingMinutes: Math.ceil(words / WORDS_PER_MINUTE),
  }
}
