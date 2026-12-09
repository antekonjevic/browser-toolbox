import { graphemes, splitLines } from '#lib/text/lines.js'

export const fields = [
  { id: 'text', type: 'textarea', label: 'Text', default: '', required: true, rows: 8 },
]

export const outputs = [
  { id: 'lines', label: 'Lines' },
  { id: 'withText', label: 'Lines with text' },
  { id: 'empty', label: 'Empty lines' },
  { id: 'different', label: 'Different lines' },
  { id: 'paragraphs', label: 'Paragraphs' },
  { id: 'longest', label: 'Longest line, in characters' },
  { id: 'average', label: 'Average line length', decimals: 1 },
]

export function build({ text }) {
  const lines = splitLines(text)
  // A line break at the very end closes the last line; it does not start a new one.
  if (lines.length > 1 && lines.at(-1) === '') lines.pop()
  const filled = lines.filter((line) => line.trim() !== '')
  const lengths = filled.map((line) => graphemes(line).length)
  // A paragraph is a run of lines with text.
  const paragraphs = lines.filter(
    (line, i) => line.trim() !== '' && (i === 0 || lines[i - 1].trim() === ''),
  ).length
  return {
    lines: lines.length,
    withText: filled.length,
    empty: lines.length - filled.length,
    different: new Set(filled).size,
    paragraphs,
    longest: Math.max(0, ...lengths),
    average: lengths.reduce((sum, length) => sum + length, 0) / Math.max(1, lengths.length),
  }
}

export const examples = [
  {
    values: { text: 'apples\npears\n\napples\nplums and cherries\n' },
    note: 'Five lines, one of them empty and one repeated',
    output: {
      lines: 5,
      withText: 4,
      empty: 1,
      different: 3,
      paragraphs: 2,
      longest: 18,
      average: 8.75,
    },
  },
  {
    values: { text: ' \n\n' },
    output: {
      lines: 2,
      withText: 0,
      empty: 2,
      different: 0,
      paragraphs: 0,
      longest: 0,
      average: 0,
    },
  },
  { values: { text: 'one line' }, includes: { lines: 1, paragraphs: 1, longest: 8, average: 8 } },
]
