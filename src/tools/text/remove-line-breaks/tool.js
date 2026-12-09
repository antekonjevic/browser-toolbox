import { splitLines } from '#lib/text/lines.js'

export const inputLabel = 'Text'
export const outputLabel = 'Text without line breaks'

export const options = [
  {
    id: 'joiner',
    type: 'segmented',
    label: 'Join lines with',
    data: [
      { value: 'space', label: 'A space' },
      { value: 'nothing', label: 'Nothing' },
    ],
    default: 'space',
  },
  {
    id: 'keepParagraphs',
    type: 'switch',
    label: 'Keep paragraphs apart (an empty line stays)',
    default: true,
  },
]

export function run(input, { joiner, keepParagraphs }) {
  const join = (text) =>
    splitLines(text)
      .map((line) => line.trim())
      .filter(Boolean)
      .join(joiner === 'space' ? ' ' : '')
  if (!keepParagraphs) return join(input)
  // An empty line, or a line of nothing but spaces, ends a paragraph.
  return input
    .replace(/\r\n?/g, '\n')
    .split(/\n[ \t]*\n\s*/)
    .map(join)
    .filter(Boolean)
    .join('\n\n')
}

export const examples = [
  {
    input: 'This sentence was\ncopied from a PDF\nand broken up.\n\nA second\nparagraph.',
    output: 'This sentence was copied from a PDF and broken up.\n\nA second paragraph.',
  },
  { input: 'one\ntwo\n\n\nthree', options: { keepParagraphs: false }, output: 'one two three' },
  { input: 'AB\r\nCD\r\n  EF  ', options: { joiner: 'nothing' }, output: 'ABCDEF' },
  {
    input: 'Dear Ann,\r\n\r\nthank you\r\nfor the book.\r\n \r\nBob',
    output: 'Dear Ann,\n\nthank you for the book.\n\nBob',
  },
]
