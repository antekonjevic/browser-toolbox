export const fields = [
  { id: 'text', type: 'textarea', label: 'Text', default: '', required: true, rows: 8 },
  {
    id: 'reading',
    type: 'number',
    label: 'Reading speed, in words per minute',
    default: 238,
    min: 50,
    max: 1500,
    step: 1,
  },
  {
    id: 'speaking',
    type: 'number',
    label: 'Speaking speed, in words per minute',
    default: 150,
    min: 50,
    max: 500,
    step: 1,
  },
]

export const outputs = [
  { id: 'words', label: 'Words' },
  { id: 'readingTime', label: 'Reading time' },
  { id: 'speakingTime', label: 'Speaking time' },
]

/** A length of time as people say it: "45 sec", "3 min 20 sec", "1 h 5 min". */
export function duration(seconds) {
  const total = Math.round(seconds)
  if (total < 60) return `${total} sec`
  const minutes = Math.floor(total / 60)
  if (minutes < 60) return total % 60 === 0 ? `${minutes} min` : `${minutes} min ${total % 60} sec`
  // Past an hour, seconds no longer matter.
  const rounded = Math.round(total / 60)
  return rounded % 60 === 0
    ? `${rounded / 60} h`
    : `${Math.floor(rounded / 60)} h ${rounded % 60} min`
}

/** Words as a reader counts them, also in text without spaces (Chinese, Japanese, Thai). */
export function countWords(text) {
  let count = 0
  for (const part of new Intl.Segmenter('en', { granularity: 'word' }).segment(text)) {
    if (part.isWordLike) count++
  }
  return count
}

export function build({ text, reading, speaking }) {
  const words = countWords(text)
  return {
    words,
    readingTime: duration((words / reading) * 60),
    speakingTime: duration((words / speaking) * 60),
  }
}

export const examples = [
  {
    values: {
      text: 'Four score and seven years ago our fathers brought forth on this continent, a new nation, conceived in Liberty, and dedicated to the proposition that all men are created equal.',
    },
    note: 'The first sentence of the Gettysburg Address, at the usual speeds',
    output: { words: 30, readingTime: '8 sec', speakingTime: '12 sec' },
  },
  {
    values: { text: 'word '.repeat(600), speaking: 120 },
    output: { words: 600, readingTime: '2 min 31 sec', speakingTime: '5 min' },
  },
  {
    values: { text: 'word '.repeat(18000), reading: 300, speaking: 150 },
    output: { words: 18000, readingTime: '1 h', speakingTime: '2 h' },
  },
  {
    values: { text: 'word '.repeat(9050), reading: 150, speaking: 100 },
    output: { words: 9050, readingTime: '1 h', speakingTime: '1 h 31 min' },
  },
]
