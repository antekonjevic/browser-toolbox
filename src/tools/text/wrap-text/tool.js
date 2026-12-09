import { splitLines } from '#lib/text/lines.js'

export const inputLabel = 'Text'
export const outputLabel = 'Wrapped text'

export const options = [
  {
    id: 'width',
    type: 'number',
    label: 'Characters in a line',
    default: 80,
    min: 1,
    max: 1000,
    integer: true,
  },
  {
    id: 'breakWords',
    type: 'switch',
    label: 'Break words that are longer than a line',
    default: false,
  },
]

/** One line broken into lines of at most `width` characters, at spaces. */
function wrapLine(line, width, breakWords) {
  const lines = []
  let current = ''
  for (let word of line.split(/[ \t]+/).filter(Boolean)) {
    if (current && current.length + 1 + word.length > width) {
      lines.push(current)
      current = ''
    }
    // A word wider than a line fills whole lines; what is left starts the next one.
    while (breakWords && word.length > width) {
      lines.push(word.slice(0, width))
      word = word.slice(width)
    }
    current = current ? `${current} ${word}` : word
  }
  lines.push(current)
  return lines.join('\n')
}

export const run = (input, { width, breakWords }) =>
  splitLines(input)
    .map((line) => wrapLine(line, width, breakWords))
    .join('\n')

export const examples = [
  {
    input:
      'The quick brown fox jumps over the lazy dog. Pack my box with five dozen liquor jugs.\n\nA second paragraph stays apart.',
    options: { width: 30 },
    output:
      'The quick brown fox jumps over\nthe lazy dog. Pack my box with\nfive dozen liquor jugs.\n\nA second paragraph stays\napart.',
  },
  {
    input: 'a verylongwordthatdoesnotfit here',
    options: { width: 10 },
    output: 'a\nverylongwordthatdoesnotfit\nhere',
  },
  {
    input: 'a verylongwordthatdoesnotfit here',
    options: { width: 10, breakWords: true },
    output: 'a\nverylongwo\nrdthatdoes\nnotfit\nhere',
  },
  {
    input: 'abcdefghij klm',
    options: { width: 3, breakWords: true },
    output: 'abc\ndef\nghi\nj\nklm',
  },
  { input: 'ab cdefgh', options: { width: 4, breakWords: true }, output: 'ab\ncdef\ngh' },
  { input: 'short line', output: 'short line' },
]
