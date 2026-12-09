import { SKIP_EMPTY_FIELD, splitLines } from '#lib/text/lines.js'

export const inputLabel = 'Lines'
export const outputLabel = 'Lines with the suffix'

export const options = [
  { id: 'suffix', type: 'text', label: 'Text to add after each line', default: ',' },
  SKIP_EMPTY_FIELD,
  { id: 'notLast', type: 'switch', label: 'Not after the last line', default: false },
]

export function run(input, { suffix, skipEmpty, notLast }) {
  const lines = splitLines(input)
  const takes = (line) => !skipEmpty || line.trim() !== ''
  const last = lines.findLastIndex(takes)
  return lines
    .map((line, index) => (takes(line) && !(notLast && index === last) ? line + suffix : line))
    .join('\n')
}

export const examples = [
  { input: 'red\ngreen\n\nblue', output: 'red,\ngreen,\n\nblue,' },
  {
    input: "'red'\n'green'\n'blue'\n",
    options: { notLast: true },
    output: "'red',\n'green',\n'blue'\n",
  },
  {
    input: 'First line\n\nSecond line',
    options: { suffix: '<br>', skipEmpty: false },
    output: 'First line<br>\n<br>\nSecond line<br>',
  },
]
