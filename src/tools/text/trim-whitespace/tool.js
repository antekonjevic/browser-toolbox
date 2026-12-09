import { splitLines } from '#lib/text/lines.js'

export const inputLabel = 'Text'
export const outputLabel = 'Trimmed text'

export const options = [
  {
    id: 'where',
    type: 'segmented',
    label: 'Trim',
    data: [
      { value: 'both', label: 'Both ends of each line' },
      { value: 'start', label: 'Line starts' },
      { value: 'end', label: 'Line ends' },
    ],
    default: 'both',
  },
  {
    id: 'collapse',
    type: 'switch',
    label: 'Collapse repeated spaces inside lines to one',
    default: false,
  },
  { id: 'removeEmpty', type: 'switch', label: 'Remove empty lines', default: false },
]

const TRIM = {
  both: (line) => line.trim(),
  start: (line) => line.trimStart(),
  end: (line) => line.trimEnd(),
}

export function run(input, { where, collapse, removeEmpty }) {
  let lines = splitLines(input).map(TRIM[where])
  // Spaces that indent a line are left alone when only its end is trimmed.
  if (collapse) lines = lines.map((line) => line.replace(/(\S)[ \t\u{a0}]{2,}/gu, '$1 '))
  if (removeEmpty) lines = lines.filter((line) => line.trim() !== '')
  return lines.join('\n')
}

export const examples = [
  { input: '  hello  \n\tworld\t\n   ', output: 'hello\nworld\n' },
  { input: '  indented  ', options: { where: 'end' }, output: '  indented' },
  { input: '  indented  ', options: { where: 'start' }, output: 'indented  ' },
  {
    input: '  too    many   spaces  \n\n\n  here\ttoo  ',
    options: { collapse: true, removeEmpty: true },
    output: 'too many spaces\nhere\ttoo',
  },
  {
    input: '    keep   the indent',
    options: { where: 'end', collapse: true },
    output: '    keep the indent',
  },
]
