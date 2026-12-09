import { WORD } from '#lib/text/english.js'
import { ToolError } from '#toolkit/tool-error.js'

export const inputLabel = 'Text'
export const outputLabel = 'Doubled words'

export const options = [
  {
    id: 'mode',
    type: 'select',
    label: 'Show',
    data: [
      { value: 'list', label: 'A list of the doubled words' },
      { value: 'fix', label: 'The text with the extra words removed' },
    ],
    default: 'list',
  },
]

/**
 * Words that follow themselves with only space between ("the the", also over
 * a line break): { word, line, from, to }, where from–to is the extra word
 * with the space before it.
 */
export function findDoubled(text) {
  const found = []
  let previous
  let line = 1
  let counted = 0
  for (const match of text.matchAll(WORD)) {
    const word = { text: match[0], start: match.index, end: match.index + match[0].length }
    if (
      previous &&
      /\p{L}/u.test(word.text) &&
      previous.text.toLowerCase() === word.text.toLowerCase() &&
      /^\s+$/.test(text.slice(previous.end, word.start))
    ) {
      // Lines are counted from where the last count stopped.
      line += text.slice(counted, previous.start).split('\n').length - 1
      counted = previous.start
      found.push({ word: `${previous.text} ${word.text}`, line, from: previous.end, to: word.end })
    }
    previous = word
  }
  return found
}

export function run(input, { mode }) {
  const text = input.replace(/\r\n?/g, '\n')
  const found = findDoubled(text)
  if (mode === 'fix') {
    let result = ''
    let last = 0
    for (const { from, to } of found) {
      result += text.slice(last, from)
      last = to
    }
    return result + text.slice(last)
  }
  if (found.length === 0) throw new ToolError('No word is typed twice in a row.')
  return found.map(({ word, line }) => `Line ${line}: ${word}`).join('\n')
}

export const examples = [
  {
    input:
      'Paris in the\nthe spring.\n\nIt is is easy to to miss, and and the The spell checker did not not notice. 10 10 is fine.',
    output:
      'Line 1: the the\nLine 4: is is\nLine 4: to to\nLine 4: and and\nLine 4: the The\nLine 4: not not',
  },
  {
    input: 'Paris in the\nthe spring. It is is easy to miss.',
    options: { mode: 'fix' },
    output: 'Paris in the spring. It is easy to miss.',
  },
  { input: 'Nothing doubled here.', options: { mode: 'fix' }, output: 'Nothing doubled here.' },
]

export const invalid = ['No, no. Every word here is fine.']
