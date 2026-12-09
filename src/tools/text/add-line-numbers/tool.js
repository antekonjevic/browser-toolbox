import { splitLines } from '#lib/text/lines.js'

export const inputLabel = 'Lines'
export const outputLabel = 'Numbered lines'

const SEPARATORS = { dot: '. ', bracket: ') ', colon: ': ', space: ' ', tab: '\t' }

export const options = [
  {
    id: 'start',
    type: 'number',
    label: 'First number',
    default: 1,
    min: 0,
    max: 1000000000,
    integer: true,
  },
  {
    id: 'separator',
    type: 'select',
    label: 'After the number',
    data: [
      { value: 'dot', label: 'Full stop: 1. line' },
      { value: 'bracket', label: 'Bracket: 1) line' },
      { value: 'colon', label: 'Colon: 1: line' },
      { value: 'space', label: 'Space: 1 line' },
      { value: 'tab', label: 'Tab' },
    ],
    default: 'dot',
  },
  { id: 'align', type: 'switch', label: 'Align the numbers to the right', default: false },
  { id: 'skipEmpty', type: 'switch', label: 'Do not number empty lines', default: false },
]

export function run(input, { start, separator, align, skipEmpty }) {
  const lines = splitLines(input)
  const numbered = (line) => !skipEmpty || line.trim() !== ''
  // The width of the last number, so that all numbers end in the same column.
  const width = String(start + lines.filter(numbered).length - 1).length
  let next = start
  return lines
    .map((line) => {
      if (!numbered(line)) return line
      const number = String(next++)
      return (align ? number.padStart(width) : number) + SEPARATORS[separator] + line
    })
    .join('\n')
}

export const examples = [
  {
    input: 'Preheat the oven\nMix the batter\nBake for 30 minutes',
    output: '1. Preheat the oven\n2. Mix the batter\n3. Bake for 30 minutes',
  },
  {
    input: 'a\nb\n\nc',
    options: { start: 9, separator: 'bracket', align: true, skipEmpty: true },
    output: ' 9) a\n10) b\n\n11) c',
  },
  {
    input: 'const a = 1\n\nreturn a',
    options: { separator: 'tab', start: 0 },
    output: '0\tconst a = 1\n1\t\n2\treturn a',
  },
  { input: 'x\ny', options: { separator: 'colon' }, output: '1: x\n2: y' },
  { input: 'x', options: { separator: 'space' }, output: '1 x' },
]
