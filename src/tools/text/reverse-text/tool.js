import { graphemes, mapLines } from '#lib/text/lines.js'

export const inputLabel = 'Text'
export const outputLabel = 'Reversed text'

export const options = [
  {
    id: 'scope',
    type: 'segmented',
    label: 'Reverse',
    data: [
      { value: 'text', label: 'The whole text' },
      { value: 'lines', label: 'Each line' },
      { value: 'words', label: 'Each word' },
    ],
    default: 'text',
  },
]

// Letter by letter as a reader sees them, so that é and 👍🏽 stay whole.
const backwards = (text) => graphemes(text).reverse().join('')

export function run(input, { scope }) {
  if (scope === 'lines') return mapLines(input, backwards)
  if (scope === 'words') return input.replace(/\S+/g, backwards)
  return backwards(input)
}

export const examples = [
  { input: 'Hello, world!', output: '!dlrow ,olleH' },
  {
    input: 'first line\nsecond line',
    options: { scope: 'lines' },
    output: 'enil tsrif\nenil dnoces',
  },
  { input: 'Never odd or even 👍🏽', options: { scope: 'words' }, output: 'reveN ddo ro neve 👍🏽' },
  { input: 'café\nnaïve', output: 'evïan\néfac' },
]
