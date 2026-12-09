import { WORD, syllables } from '#lib/text/english.js'
import { ToolError } from '#toolkit/tool-error.js'

export const fields = [
  { id: 'text', type: 'textarea', label: 'English text', default: '', required: true, rows: 8 },
]

export const outputs = [
  { id: 'ease', label: 'Flesch reading ease', decimals: 1 },
  { id: 'grade', label: 'Flesch-Kincaid grade level', decimals: 1 },
  { id: 'sentences', label: 'Sentences' },
  { id: 'words', label: 'Words' },
  { id: 'syllables', label: 'Syllables' },
  { id: 'wordsPerSentence', label: 'Words per sentence', decimals: 1 },
  { id: 'syllablesPerWord', label: 'Syllables per word', decimals: 2 },
]

// Flesch's reading ease bands: [lowest score, what it means].
const LEVELS = [
  [90, 'Very easy to read: 5th grade, an average 11-year-old'],
  [80, 'Easy to read: 6th grade, conversational English'],
  [70, 'Fairly easy to read: 7th grade'],
  [60, 'Plain English: 8th and 9th grade, 13 to 15 years old'],
  [50, 'Fairly difficult to read: 10th to 12th grade'],
  [30, 'Difficult to read: college level'],
  [10, 'Very difficult to read: college graduate level'],
  [-Infinity, 'Extremely difficult to read: professional and academic texts'],
]

/** What a Flesch reading ease score means. */
export const levelOf = (ease) => LEVELS.find(([lowest]) => ease >= lowest)[1]

export function build({ text }) {
  const words = (text.match(WORD) ?? []).filter((word) => /\p{L}/u.test(word))
  if (words.length === 0) throw new ToolError('Enter a text with words in it.')
  let sentences = 0
  for (const part of new Intl.Segmenter('en', { granularity: 'sentence' }).segment(text)) {
    if (/\p{L}/u.test(part.segment)) sentences++
  }
  const syllableCount = words.reduce((sum, word) => sum + syllables(word), 0)
  const wordsPerSentence = words.length / sentences
  const syllablesPerWord = syllableCount / words.length
  const ease = 206.835 - 1.015 * wordsPerSentence - 84.6 * syllablesPerWord
  return {
    ease,
    grade: 0.39 * wordsPerSentence + 11.8 * syllablesPerWord - 15.59,
    level: levelOf(ease),
    sentences,
    words: words.length,
    syllables: syllableCount,
    wordsPerSentence,
    syllablesPerWord,
  }
}

export const examples = [
  {
    values: {
      text: 'The cat sat on the mat. It was a warm day, and the sun was out. Nobody wanted to move.',
    },
    note: 'Three short sentences of everyday words',
    output: {
      ease: 107.00833333333333,
      grade: -0.00999999999999801,
      level: 'Very easy to read: 5th grade, an average 11-year-old',
      sentences: 3,
      words: 20,
      syllables: 22,
      wordsPerSentence: 6.666666666666667,
      syllablesPerWord: 1.1,
    },
  },
  {
    values: {
      text: 'The implementation of comprehensive organizational restructuring necessitates considerable interdepartmental coordination.',
    },
    output: {
      ease: -141.71499999999997,
      grade: 35.510000000000005,
      level: 'Extremely difficult to read: professional and academic texts',
      sentences: 1,
      words: 10,
      syllables: 40,
      wordsPerSentence: 10,
      syllablesPerWord: 4,
    },
  },
  // A sentence of numbers only is not counted.
  { values: { text: '2 + 2 = 4. Simple.' }, includes: { sentences: 1, words: 1, syllables: 2 } },
]

export const invalid = [{ values: { text: '12 + 30 = 42' } }, { values: { text: '?!' } }]
