import { WORD } from '#lib/text/english.js'
import { frequencyTable, tally } from '#lib/text/frequency.js'
import { findFillers } from '#lib/text/writing.js'
import { markParts } from '#toolkit/mark-parts.js'

export const highlightsLabel = 'Your text, with filler words highlighted'
export const placeholder =
  'Filler words such as "just", "really" and "in order to" are highlighted here.'
export const outputLabel = 'Fillers found'

export const fields = [
  { id: 'text', type: 'textarea', label: 'English text', default: '', required: true, rows: 8 },
]

export const outputs = [
  { id: 'count', label: 'Filler words and phrases' },
  { id: 'words', label: 'Words' },
  { id: 'share', label: 'Fillers per 100 words', decimals: 1 },
]

export function build({ text }) {
  const found = findFillers(text)
  const words = (text.match(WORD) ?? []).length
  return {
    count: found.length,
    words,
    share: words === 0 ? 0 : (found.length / words) * 100,
    parts: markParts(
      text,
      found.map(({ from, to }) => ({ from, to, mark: 'Filler' })),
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
      text: 'I just think that, at the end of the day, we really need to basically start over. It’s kind of a big deal, and I really mean it. In order to win, just ship.',
    },
    note: 'Three sentences padded with fillers',
    output: {
      count: 8,
      words: 34,
      share: 23.52941176470588,
      parts: [
        { text: 'I ' },
        { text: 'just', mark: 'Filler' },
        { text: ' think that, ' },
        { text: 'at the end of the day', mark: 'Filler' },
        { text: ', we ' },
        { text: 'really', mark: 'Filler' },
        { text: ' need to ' },
        { text: 'basically', mark: 'Filler' },
        { text: ' start over. It’s ' },
        { text: 'kind of', mark: 'Filler' },
        { text: ' a big deal, and I ' },
        { text: 'really', mark: 'Filler' },
        { text: ' mean it. ' },
        { text: 'In order to', mark: 'Filler' },
        { text: ' win, ' },
        { text: 'just', mark: 'Filler' },
        { text: ' ship.' },
      ],
      text: 'just: 2\nreally: 2\nat the end of the day: 1\nbasically: 1\nkind of: 1\nin order to: 1',
    },
  },
  {
    values: { text: 'Ship the fix today. Justice is not adjusted.' },
    output: {
      count: 0,
      words: 8,
      share: 0,
      parts: [{ text: 'Ship the fix today. Justice is not adjusted.' }],
      text: '',
    },
  },
  { values: { text: '…' }, includes: { count: 0, words: 0, share: 0 } },
]
