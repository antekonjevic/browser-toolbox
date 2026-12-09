import { STOP_WORDS, WORD } from '#lib/text/english.js'
import {
  FORMAT_FIELD,
  ORDER_FIELD,
  PERCENT_FIELD,
  frequencyTable,
  tally,
} from '#lib/text/frequency.js'
import { ToolError } from '#toolkit/tool-error.js'

export const inputLabel = 'Text'
export const outputLabel = 'Words and counts'

export const options = [
  {
    id: 'ignoreCase',
    type: 'switch',
    label: 'Count "The" and "the" as one word',
    default: true,
  },
  {
    id: 'stopWords',
    type: 'switch',
    label: 'Leave out common English words (the, and, of…)',
    default: false,
  },
  {
    id: 'shortest',
    type: 'number',
    label: 'Shortest word to count, in letters',
    default: 1,
    min: 1,
    max: 30,
    step: 1,
  },
  ORDER_FIELD,
  FORMAT_FIELD,
  PERCENT_FIELD,
]

export function run(input, { ignoreCase, stopWords, shortest, order, format, percent }) {
  const list = (input.match(WORD) ?? [])
    .map((word) => word.replaceAll('’', "'"))
    .map((word) => (ignoreCase ? word.toLowerCase() : word))
    .filter((word) => word.length >= shortest)
    .filter((word) => !stopWords || !STOP_WORDS.has(word.toLowerCase()))
  if (list.length === 0) throw new ToolError('There are no words to count in this text.')
  return frequencyTable(tally(list), { order, format, percent })
}

export const examples = [
  {
    input: 'The cat sat on the mat. The dog didn’t sit; the dog ran, and the cat watched.',
    output:
      "the: 5\ncat: 2\ndog: 2\nsat: 1\non: 1\nmat: 1\ndidn't: 1\nsit: 1\nran: 1\nand: 1\nwatched: 1",
  },
  {
    input: 'The cat sat on the mat. The dog didn’t sit; the dog ran, and the cat watched.',
    options: { stopWords: true, shortest: 3, order: 'name', percent: true },
    output:
      'cat: 2 (22.2%)\ndog: 2 (22.2%)\nmat: 1 (11.1%)\nran: 1 (11.1%)\nsat: 1 (11.1%)\nsit: 1 (11.1%)\nwatched: 1 (11.1%)',
  },
  {
    input: 'Go go GO stop',
    options: { ignoreCase: false, format: 'tsv', percent: true },
    output: 'Go\t1\t25.0%\ngo\t1\t25.0%\nGO\t1\t25.0%\nstop\t1\t25.0%',
  },
  { input: 'b a b', options: { format: 'tsv' }, output: 'b\t2\na\t1' },
]

export const invalid = [
  '… — !',
  { input: 'It is the one', options: { stopWords: true, shortest: 4 } },
]
