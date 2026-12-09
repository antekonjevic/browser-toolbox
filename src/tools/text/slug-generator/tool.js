import { removeAccents } from '#lib/text/accents.js'
import { STOP_WORDS } from '#lib/text/english.js'
import { mapLines } from '#lib/text/lines.js'

export const inputLabel = 'Titles, one per line'
export const outputLabel = 'Slugs'

export const options = [
  {
    id: 'separator',
    type: 'select',
    label: 'Join words with',
    data: [
      { value: '-', label: 'A hyphen (my-first-post)' },
      { value: '_', label: 'An underscore (my_first_post)' },
    ],
    default: '-',
  },
  { id: 'lowercase', type: 'switch', label: 'Lowercase', default: true },
  {
    id: 'latin',
    type: 'switch',
    label: 'Only the letters a to z and digits',
    default: true,
  },
  {
    id: 'stopWords',
    type: 'switch',
    label: 'Leave out common English words (a, the, of…)',
    default: false,
  },
  {
    id: 'maxLength',
    type: 'number',
    label: 'Longest slug, in characters (0 for no limit)',
    default: 0,
    min: 0,
    max: 500,
    step: 1,
  },
]

/** A title as a slug; a slug that is too long is cut between words. */
export function slug(title, { separator, lowercase, latin, stopWords, maxLength }) {
  const text = (latin ? removeAccents(title) : title.normalize('NFC'))
    .replace(/['’]/g, '')
    .replace(/&/g, ' and ')
  let parts = text.split(latin ? /[^A-Za-z0-9]+/ : /[^\p{L}\p{M}\p{N}]+/u).filter(Boolean)
  if (lowercase) parts = parts.map((part) => part.toLowerCase())
  if (stopWords) {
    const kept = parts.filter((part) => !STOP_WORDS.has(part.toLowerCase()))
    // A title made of common words only ("To be or not to be") keeps them.
    if (kept.length > 0) parts = kept
  }
  if (maxLength > 0) {
    const kept = []
    for (const part of parts) {
      if ([...kept, part].join(separator).length > maxLength) break
      kept.push(part)
    }
    // One very long word is cut rather than dropped.
    parts = kept.length > 0 ? kept : parts.slice(0, 1).map((part) => part.slice(0, maxLength))
  }
  return parts.join(separator)
}

export const run = (input, options) => mapLines(input, (line) => slug(line, options))

export const examples = [
  {
    input: '10 Tips for Crème Brûlée & Other Desserts!\nWhat’s New in Version 2.0?',
    output: '10-tips-for-creme-brulee-and-other-desserts\nwhats-new-in-version-2-0',
  },
  {
    input: 'The Quick Brown Fox Jumps Over the Lazy Dog\nTo Be or Not to Be',
    options: { separator: '_', stopWords: true, maxLength: 20 },
    output: 'quick_brown_fox\nto_be_or_not_to_be',
  },
  {
    input: 'Größe und Maße: 東京 Guide\nSupercalifragilistic',
    options: { latin: false, lowercase: false, maxLength: 12 },
    output: 'Größe-und\nSupercalifra',
  },
]
