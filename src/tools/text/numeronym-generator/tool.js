import { mapLines } from '#lib/text/lines.js'

export const inputLabel = 'Words'
export const outputLabel = 'Numeronyms'

export const options = [
  {
    id: 'mode',
    type: 'select',
    label: 'Shorten',
    data: [
      { value: 'word', label: 'Each word on its own' },
      { value: 'line', label: 'Each line as one word (Andreessen Horowitz: A16z)' },
    ],
    default: 'word',
  },
  {
    id: 'shortest',
    type: 'number',
    label: 'Shorten words of at least this many letters',
    default: 4,
    min: 3,
    max: 30,
    step: 1,
  },
  { id: 'lowercase', type: 'switch', label: 'Lowercase', default: false },
]

/** First letter, how many letters are left out, last letter; shorter words stay. */
export function numeronym(letters, shortest) {
  const chars = Array.from(letters)
  if (chars.length < shortest) return letters
  return `${chars[0]}${chars.length - 2}${chars.at(-1)}`
}

export function run(input, { mode, shortest, lowercase }) {
  const text = lowercase ? input.toLowerCase() : input
  if (mode === 'word') {
    return text.replace(/[\p{L}\p{M}]+/gu, (word) => numeronym(word, shortest))
  }
  return mapLines(text, (line) => {
    const letters = line.replace(/[^\p{L}\p{N}]/gu, '')
    // A line that is too short to shorten stays as it is written.
    return Array.from(letters).length < shortest ? line : numeronym(letters, shortest)
  })
}

export const examples = [
  {
    input: 'internationalization\nlocalization\naccessibility\nKubernetes',
    output: 'i18n\nl10n\na11y\nK8s',
  },
  {
    input: 'We need better Observability and Interoperability, not ads.',
    options: { shortest: 10, lowercase: true },
    output: 'we need better o11y and i14y, not ads.',
  },
  {
    input: 'Andreessen Horowitz\n\nWorld Wide Web\nGo',
    options: { mode: 'line' },
    output: 'A16z\n\nW10b\nGo',
  },
]
