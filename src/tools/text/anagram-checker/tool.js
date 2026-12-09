import { removeAccents } from '#lib/text/accents.js'
import { tally } from '#lib/text/frequency.js'
import { ToolError } from '#toolkit/tool-error.js'

export const outputLabel = 'Result'

export const fields = [
  {
    id: 'first',
    type: 'text',
    label: 'First word or phrase',
    default: '',
    required: true,
  },
  {
    id: 'second',
    type: 'text',
    label: 'Second word or phrase',
    default: '',
    required: true,
  },
]

/** The letters and digits of a text, without capitals, accents, spaces or punctuation. */
const letters = (text) =>
  Array.from(removeAccents(text).toLowerCase()).filter((char) => /[\p{L}\p{N}]/u.test(char))

/** "a, e ×2, t": the letters that one side has more of. */
function extra(counts, other) {
  const list = []
  for (const [letter, count] of [...counts].sort(([a], [b]) => a.localeCompare(b, 'en'))) {
    const more = count - (other.get(letter) ?? 0)
    if (more > 0) list.push(more === 1 ? letter : `${letter} ×${more}`)
  }
  return list.join(', ')
}

export function build({ first, second }) {
  const [a, b] = [letters(first), letters(second)]
  if (a.length === 0 || b.length === 0) {
    throw new ToolError('Both sides need at least one letter or digit.')
  }
  const [countsA, countsB] = [tally(a), tally(b)]
  const [onlyFirst, onlySecond] = [extra(countsA, countsB), extra(countsB, countsA)]
  if (onlyFirst === '' && onlySecond === '') {
    const same = a.join('') === b.join('')
    return [
      same
        ? 'These are the same letters in the same order: the same text, not an anagram.'
        : 'Yes, these are anagrams of each other.',
      `Both use ${a.length} letters: ${[...a].sort((x, y) => x.localeCompare(y, 'en')).join(' ')}`,
    ].join('\n')
  }
  return [
    'No, these are not anagrams.',
    ...(onlyFirst ? [`Only in the first: ${onlyFirst}`] : []),
    ...(onlySecond ? [`Only in the second: ${onlySecond}`] : []),
  ].join('\n')
}

export const examples = [
  {
    values: { first: 'Dormitory', second: 'dirty room' },
    output: 'Yes, these are anagrams of each other.\nBoth use 9 letters: d i m o o r r t y',
  },
  {
    values: { first: 'listen', second: 'silence' },
    output: 'No, these are not anagrams.\nOnly in the first: t\nOnly in the second: c, e',
  },
  {
    values: { first: 'apple', second: 'pale' },
    output: 'No, these are not anagrams.\nOnly in the first: p',
  },
  {
    values: { first: 'care', second: 'racer' },
    output: 'No, these are not anagrams.\nOnly in the second: r',
  },
  {
    values: { first: 'Élan', second: 'elan!' },
    output:
      'These are the same letters in the same order: the same text, not an anagram.\nBoth use 4 letters: a e l n',
  },
  {
    values: { first: 'banana', second: 'ban' },
    output: 'No, these are not anagrams.\nOnly in the first: a ×2, n',
  },
]

export const invalid = [{ values: { first: '?!', second: 'word' } }]
