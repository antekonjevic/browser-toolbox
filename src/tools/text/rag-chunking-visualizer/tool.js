// A text cut into chunks the way it is done before indexing it for retrieval, shown chunk by chunk.
import { chunkParts, chunkText } from '#lib/text/chunking.js'

export const fields = [
  { id: 'text', type: 'textarea', label: 'Text', default: '', required: true, rows: 8 },
  {
    id: 'method',
    type: 'select',
    label: 'Cut',
    data: [
      {
        value: 'paragraphs',
        label: 'Between paragraphs, then lines, sentences, words (recursive)',
      },
      { value: 'sentences', label: 'Between sentences' },
      { value: 'words', label: 'Between words' },
      { value: 'fixed', label: 'Anywhere, at a fixed size' },
    ],
    default: 'paragraphs',
  },
  {
    id: 'unit',
    type: 'segmented',
    label: 'Measure in',
    data: [
      { value: 'characters', label: 'Characters' },
      { value: 'words', label: 'Words' },
    ],
    default: 'characters',
  },
  {
    id: 'size',
    type: 'number',
    label: 'Chunk size',
    default: 500,
    min: 1,
    max: 100_000,
    integer: true,
  },
  { id: 'overlap', type: 'number', label: 'Overlap', default: 50, min: 0, integer: true },
]

export const outputs = [
  { id: 'count', label: 'Chunks' },
  { id: 'average', label: 'Average size', decimals: 1 },
  { id: 'smallest', label: 'Smallest' },
  { id: 'largest', label: 'Largest' },
  { id: 'repeated', label: 'Repeated by the overlap', decimals: 1, suffix: '%' },
]

export const outputLabel = 'Chunks as JSON'

/** How much a stretch of text holds, in the unit the chunks are measured in. */
const measure = (text, unit) =>
  unit === 'words' ? (text.match(/\S+/g) ?? []).length : [...text].length

export function build({ text, method, unit, size, overlap }) {
  const chunks = chunkText(text, { method, unit, size, overlap })
  const stretches = chunkParts(text, chunks)
  // A stretch that is in two chunks is there once too often, one in three chunks twice.
  let [held, extra] = [0, 0]
  for (const stretch of stretches) {
    if (stretch.chunks.length === 0) continue
    const amount = measure(stretch.text, unit)
    held += amount
    extra += amount * (stretch.chunks.length - 1)
  }
  const sizes = chunks.map((chunk) => chunk.size)
  const sum = sizes.reduce((total, one) => total + one, 0)
  return {
    count: chunks.length,
    average: chunks.length ? sum / chunks.length : 0,
    smallest: sizes.reduce((least, one) => Math.min(least, one), sizes[0] ?? 0),
    largest: sizes.reduce((most, one) => Math.max(most, one), 0),
    repeated: held ? (extra / held) * 100 : 0,
    unit,
    stretches,
    text: JSON.stringify(
      chunks.map(({ start, end }) => text.slice(start, end)),
      null,
      2,
    ),
  }
}

const SAMPLE =
  'Retrieval starts with chunks. A long document is cut into pieces small enough to search.\n\n' +
  'Each piece is stored with its place in the document. When a question comes in, the pieces closest to it are looked up.\n\n' +
  'Overlap repeats the end of one chunk at the start of the next, so that a sentence cut in two is still whole somewhere.'

export const examples = [
  {
    values: { text: SAMPLE, method: 'sentences', unit: 'characters', size: 130, overlap: 60 },
    note: 'Three short paragraphs cut between sentences, into chunks of at most 130 characters with an overlap of 60',
    output: {
      count: 4,
      average: 109,
      smallest: 88,
      largest: 118,
      repeated: 33.74233128834356,
      unit: 'characters',
      stretches: [
        { text: 'Retrieval starts with chunks. ', chunks: [1] },
        { text: 'A long document is cut into pieces small enough to search.', chunks: [1, 2] },
        { text: '\n\n', chunks: [2] },
        { text: 'Each piece is stored with its place in the document.', chunks: [2, 3] },
        { text: ' When a question comes in, the pieces closest to it are looked up.', chunks: [3] },
        { text: '\n\n', chunks: [] },
        {
          text: 'Overlap repeats the end of one chunk at the start of the next, so that a sentence cut in two is still whole somewhere.',
          chunks: [4],
        },
      ],
      text: '[\n  "Retrieval starts with chunks. A long document is cut into pieces small enough to search.",\n  "A long document is cut into pieces small enough to search.\\n\\nEach piece is stored with its place in the document.",\n  "Each piece is stored with its place in the document. When a question comes in, the pieces closest to it are looked up.",\n  "Overlap repeats the end of one chunk at the start of the next, so that a sentence cut in two is still whole somewhere."\n]',
    },
  },
  {
    values: { text: SAMPLE, method: 'paragraphs', unit: 'characters', size: 250, overlap: 0 },
    includes: { count: 2, average: 163, smallest: 118, largest: 208, repeated: 0 },
  },
  {
    values: { text: 'abcdefghij', method: 'fixed', unit: 'characters', size: 4, overlap: 1 },
    output: {
      count: 3,
      average: 4,
      smallest: 4,
      largest: 4,
      repeated: 20,
      unit: 'characters',
      stretches: [
        { text: 'abc', chunks: [1] },
        { text: 'd', chunks: [1, 2] },
        { text: 'ef', chunks: [2] },
        { text: 'g', chunks: [2, 3] },
        { text: 'hij', chunks: [3] },
      ],
      text: '[\n  "abcd",\n  "defg",\n  "ghij"\n]',
    },
  },
  {
    values: {
      text: 'one two three four five',
      method: 'words',
      unit: 'words',
      size: 2,
      overlap: 1,
    },
    output: {
      count: 4,
      average: 2,
      smallest: 2,
      largest: 2,
      repeated: 60,
      unit: 'words',
      stretches: [
        { text: 'one ', chunks: [1] },
        { text: 'two', chunks: [1, 2] },
        { text: ' ', chunks: [2] },
        { text: 'three', chunks: [2, 3] },
        { text: ' ', chunks: [3] },
        { text: 'four', chunks: [3, 4] },
        { text: ' five', chunks: [4] },
      ],
      text: '[\n  "one two",\n  "two three",\n  "three four",\n  "four five"\n]',
    },
  },
  {
    values: { text: ' \n ', method: 'fixed', unit: 'characters', size: 4, overlap: 1 },
    output: {
      count: 0,
      average: 0,
      smallest: 0,
      largest: 0,
      repeated: 0,
      unit: 'characters',
      stretches: [{ text: ' \n ', chunks: [] }],
      text: '[]',
    },
  },
]

export const invalid = [
  { values: { text: 'abc', size: 10, overlap: 10 } },
  { values: { text: 'abc', size: 5, overlap: 50 } },
]
