import { ToolError } from '#toolkit/tool-error.js'

export const inputLabel = 'Text to repeat'
export const outputLabel = 'Repeated text'

const SEPARATORS = { nothing: '', space: ' ', line: '\n', comma: ', ' }
const MAX_LENGTH = 2_000_000

export const options = [
  {
    id: 'times',
    type: 'number',
    label: 'How many times',
    default: 3,
    min: 1,
    max: 100000,
    integer: true,
  },
  {
    id: 'separator',
    type: 'select',
    label: 'Between the copies',
    data: [
      { value: 'line', label: 'A line break' },
      { value: 'space', label: 'A space' },
      { value: 'comma', label: 'A comma and a space' },
      { value: 'nothing', label: 'Nothing' },
    ],
    default: 'line',
  },
]

export function run(input, { times, separator }) {
  const length = (input.length + SEPARATORS[separator].length) * times
  if (length > MAX_LENGTH) {
    throw new ToolError(
      `That would be ${length.toLocaleString('en-US')} characters. The limit is ${MAX_LENGTH.toLocaleString('en-US')}: repeat fewer times or a shorter text.`,
    )
  }
  return Array(times).fill(input).join(SEPARATORS[separator])
}

export const examples = [
  {
    input: 'All work and no play makes Jack a dull boy.',
    output:
      'All work and no play makes Jack a dull boy.\nAll work and no play makes Jack a dull boy.\nAll work and no play makes Jack a dull boy.',
  },
  { input: 'na', options: { times: 8, separator: 'space' }, output: 'na na na na na na na na' },
  { input: 'ab', options: { times: 4, separator: 'nothing' }, output: 'abababab' },
  { input: '?', options: { times: 3, separator: 'comma' }, output: '?, ?, ?' },
]

export const invalid = [{ input: 'x'.repeat(100), options: { times: 100000 } }]
