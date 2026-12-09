import { frequencyTable, tally } from '#lib/text/frequency.js'
import { findPassive, sentencesWith } from '#lib/text/writing.js'
import { markParts } from '#toolkit/mark-parts.js'

export const highlightsLabel = 'Your text, with passive voice highlighted'
export const placeholder = 'Passive constructions such as "was written" are highlighted here.'
export const outputLabel = 'Passive phrases found'

export const fields = [
  { id: 'text', type: 'textarea', label: 'English text', default: '', required: true, rows: 8 },
]

export const outputs = [
  { id: 'count', label: 'Passive constructions' },
  { id: 'sentences', label: 'Sentences' },
  { id: 'share', label: 'Sentences with passive voice', decimals: 0, suffix: '%' },
]

export function build({ text }) {
  const found = findPassive(text)
  const { sentences, holding } = sentencesWith(text, found)
  return {
    count: found.length,
    sentences,
    share: sentences === 0 ? 0 : (holding / sentences) * 100,
    parts: markParts(
      text,
      found.map(({ from, to }) => ({ from, to, mark: 'Passive voice' })),
    ),
    text:
      found.length === 0
        ? ''
        : frequencyTable(tally(found.map(({ phrase }) => phrase)), {
            order: 'count',
            format: 'text',
            percent: false,
          }),
  }
}

export const examples = [
  {
    values: {
      text: 'The report was written by the intern. Mistakes were made, and the deadline was not even met. We fixed it, though the client is still worried. The files are being sent now, and the report was written again.',
    },
    note: 'Four sentences, three of them with passive voice',
    output: {
      count: 5,
      sentences: 4,
      share: 75,
      parts: [
        { text: 'The report ' },
        { text: 'was written', mark: 'Passive voice' },
        { text: ' by the intern. Mistakes ' },
        { text: 'were made', mark: 'Passive voice' },
        { text: ', and the deadline ' },
        { text: 'was not even met', mark: 'Passive voice' },
        { text: '. We fixed it, though the client is still worried. The files ' },
        { text: 'are being sent', mark: 'Passive voice' },
        { text: ' now, and the report ' },
        { text: 'was written', mark: 'Passive voice' },
        { text: ' again.' },
      ],
      text: 'was written: 2\nwere made: 1\nwas not even met: 1\nare being sent: 1',
    },
  },
  {
    values: { text: 'We wrote the report. I am tired, indeed, and they were happy.' },
    output: {
      count: 0,
      sentences: 2,
      share: 0,
      parts: [{ text: 'We wrote the report. I am tired, indeed, and they were happy.' }],
      text: '',
    },
  },
  { values: { text: '12 + 30' }, includes: { count: 0, sentences: 0, share: 0 } },
]
