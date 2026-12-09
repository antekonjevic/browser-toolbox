export const inputLabel = 'Comma-separated values'
export const outputLabel = 'List (one item per line)'

const DELIMITERS = { comma: ',', semicolon: ';', tab: '\t', pipe: '|', space: ' ' }

export const options = [
  {
    id: 'delimiter',
    type: 'select',
    label: 'Items are separated by',
    data: [
      { value: 'comma', label: 'Comma' },
      { value: 'semicolon', label: 'Semicolon' },
      { value: 'tab', label: 'Tab' },
      { value: 'pipe', label: 'Pipe |' },
      { value: 'space', label: 'Space' },
    ],
    default: 'comma',
  },
  { id: 'trim', type: 'switch', label: 'Remove spaces around items', default: true },
  { id: 'unquote', type: 'switch', label: 'Remove quotes around items', default: true },
  { id: 'removeEmpty', type: 'switch', label: 'Leave out empty items', default: true },
]

export function run(input, { delimiter, trim, unquote, removeEmpty }) {
  // A line break also ends an item, so several lines of values make one list.
  let items = input.split(/\r\n|\r|\n/).flatMap((line) => line.split(DELIMITERS[delimiter]))
  if (trim) items = items.map((item) => item.trim())
  if (unquote) items = items.map((item) => item.replace(/^(["'])(.*)\1$/, '$2'))
  if (removeEmpty) items = items.filter((item) => item.trim() !== '')
  return items.join('\n')
}

export const examples = [
  { input: 'apple, banana, cherry', output: 'apple\nbanana\ncherry' },
  {
    input: '"red";"green";;\'blue\'',
    options: { delimiter: 'semicolon' },
    output: 'red\ngreen\nblue',
  },
  {
    input: 'a, b,,c\nd',
    options: { trim: false, unquote: false, removeEmpty: false },
    output: 'a\n b\n\nc\nd',
  },
  { input: 'one two  three', options: { delimiter: 'space' }, output: 'one\ntwo\nthree' },
  { input: 'x|y', options: { delimiter: 'pipe' }, output: 'x\ny' },
  { input: 'x\ty', options: { delimiter: 'tab' }, output: 'x\ny' },
]
