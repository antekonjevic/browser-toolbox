import { graphemes } from '#lib/text/lines.js'

export const fields = [
  { id: 'text', type: 'textarea', label: 'Text', default: '', required: true, rows: 8 },
]

export const outputs = [
  { id: 'characters', label: 'Characters' },
  { id: 'withoutSpaces', label: 'Without spaces' },
  { id: 'letters', label: 'Letters' },
  { id: 'digits', label: 'Digits' },
  { id: 'spaces', label: 'Spaces and line breaks' },
  { id: 'symbols', label: 'Punctuation, symbols and emoji' },
  { id: 'bytes', label: 'Bytes in UTF-8' },
]

/**
 * Counts characters the way a reader does: "é" is one, and so is an emoji
 * with a skin tone, though each is stored as several code points.
 */
export function build({ text }) {
  const chars = graphemes(text)
  const count = (pattern) => chars.filter((char) => pattern.test(char)).length
  const [letters, digits, spaces] = [count(/^\p{L}/u), count(/^\p{N}/u), count(/^\s+$/u)]
  return {
    characters: chars.length,
    withoutSpaces: chars.length - spaces,
    letters,
    digits,
    spaces,
    symbols: chars.length - letters - digits - spaces,
    bytes: new TextEncoder().encode(text).length,
  }
}

export const examples = [
  {
    values: { text: 'Hello, World! 👍🏽\nIt is 2026.' },
    note: 'A short text with an emoji and a line break',
    output: {
      characters: 27,
      withoutSpaces: 22,
      letters: 14,
      digits: 4,
      spaces: 5,
      symbols: 4,
      bytes: 34,
    },
  },
  {
    values: { text: 'café' },
    includes: { characters: 4, letters: 4, bytes: 5 },
  },
]
