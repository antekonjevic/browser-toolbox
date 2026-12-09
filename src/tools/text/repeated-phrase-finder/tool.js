import { STOP_WORDS, words } from '#lib/text/english.js'
import { FORMAT_FIELD, frequencyTable, tally } from '#lib/text/frequency.js'
import { ToolError } from '#toolkit/tool-error.js'

export const inputLabel = 'Text'
export const outputLabel = 'Repeated phrases'

export const options = [
  { id: 'length', type: 'number', label: 'Words in a phrase', default: 3, min: 2, max: 8, step: 1 },
  {
    id: 'times',
    type: 'number',
    label: 'Used at least this many times',
    default: 2,
    min: 2,
    max: 100,
    step: 1,
  },
  {
    id: 'skipCommon',
    type: 'switch',
    label: 'Skip phrases made only of common words (of the, it is…)',
    default: true,
  },
  FORMAT_FIELD,
]

// A phrase does not run over the end of a sentence, a clause in brackets or a line.
const BREAKS = /[.!?;:()[\]"“”\n]+/

/** How often each phrase of `length` words occurs, in order of first appearance. */
export function phrases(text, length, skipCommon = false) {
  const found = []
  for (const sentence of text.split(BREAKS)) {
    const list = words(sentence)
    for (let i = 0; i + length <= list.length; i++) {
      const phrase = list.slice(i, i + length)
      if (skipCommon && phrase.every((word) => STOP_WORDS.has(word))) continue
      found.push(phrase.join(' '))
    }
  }
  return tally(found)
}

export function run(input, { length, times, skipCommon, format }) {
  const counts = phrases(input, length, skipCommon)
  for (const [phrase, count] of counts) if (count < times) counts.delete(phrase)
  if (counts.size === 0) {
    throw new ToolError(`No phrase of ${length} words is used ${times} times or more.`)
  }
  return frequencyTable(counts, { order: 'count', format, percent: false })
}

export const examples = [
  {
    input:
      'At the end of the day, we ship. At the end of the day, users decide. It is what it is, and at the end of the week we rest.',
    output: 'at the end: 3\nthe end of: 3\nend of the: 3\nof the day: 2',
  },
  {
    input: 'It is what it is. It is late. The red door, the red door, the red door!',
    options: { length: 2, times: 3, skipCommon: false, format: 'tsv' },
    output: 'it is\t3\nthe red\t3\nred door\t3',
  },
]

export const invalid = [
  'Every phrase here is used once.',
  { input: 'It is what it is. It is.', options: { length: 2 } },
]
