import {
  FORMAT_FIELD,
  ORDER_FIELD,
  PERCENT_FIELD,
  frequencyTable,
  tally,
} from '#lib/text/frequency.js'
import { codePointName, invisibleName } from '#lib/text/invisible.js'
import { graphemes } from '#lib/text/lines.js'
import { ToolError } from '#toolkit/tool-error.js'

export const inputLabel = 'Text'
export const outputLabel = 'Characters and counts'

export const options = [
  {
    id: 'count',
    type: 'select',
    label: 'Count',
    data: [
      { value: 'visible', label: 'Everything except spaces and line breaks' },
      { value: 'all', label: 'Everything, also spaces and line breaks' },
      { value: 'letters', label: 'Letters only' },
    ],
    default: 'visible',
  },
  {
    id: 'ignoreCase',
    type: 'switch',
    label: 'Count capital and small letters together',
    default: false,
  },
  ORDER_FIELD,
  FORMAT_FIELD,
  PERCENT_FIELD,
]

const SPACES = { ' ': 'Space', '\n': 'Line break', '\t': 'Tab' }

/** A character as the table shows it: what cannot be seen gets a name. */
function shown(char) {
  if (char in SPACES) return SPACES[char]
  const name = invisibleName(char)
  return name ? `${name} (${codePointName(char.codePointAt(0))})` : char
}

export function run(input, { count, ignoreCase, order, format, percent }) {
  const chars = graphemes(input.replace(/\r\n?/g, '\n'))
    .filter((char) => {
      if (count === 'letters') return /^\p{L}/u.test(char)
      return count === 'all' || char.trim() !== ''
    })
    .map((char) => shown(ignoreCase ? char.toLowerCase() : char))
  if (chars.length === 0) throw new ToolError('There is nothing to count in this text.')
  return frequencyTable(tally(chars), { order, format, percent })
}

export const examples = [
  { input: 'Hello, World!', output: 'l: 3\no: 2\nH: 1\ne: 1\n,: 1\nW: 1\nr: 1\nd: 1\n!: 1' },
  {
    input: 'Hello, World! 👍🏽',
    options: { count: 'letters', ignoreCase: true, order: 'name', percent: true },
    output:
      'd: 1 (10.0%)\ne: 1 (10.0%)\nh: 1 (10.0%)\nl: 3 (30.0%)\no: 2 (20.0%)\nr: 1 (10.0%)\nw: 1 (10.0%)',
  },
  {
    input: 'a b\n\tb' + String.fromCodePoint(0xa0, 0x200b),
    options: { count: 'all', format: 'tsv' },
    output:
      'b\t2\na\t1\nSpace\t1\nLine break\t1\nTab\t1\nNo-break space (U+00A0)\t1\nZero-width space (U+200B)\t1',
  },
]

export const invalid = ['   \n ', { input: '123 + 4', options: { count: 'letters' } }]
