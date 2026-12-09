import { SORT_FIELD, UNIQUE_FIELD, foundList } from '#lib/text/extract.js'

export const inputLabel = 'Text'
export const outputLabel = 'Hashtags'

export const options = [
  UNIQUE_FIELD,
  SORT_FIELD,
  { id: 'sign', type: 'switch', label: 'Keep the # sign', default: true },
  {
    id: 'separator',
    type: 'select',
    label: 'Separate with',
    data: [
      { value: '\n', label: 'A new line' },
      { value: ' ', label: 'A space' },
    ],
    default: '\n',
  },
]

// A # in the middle of a word ("C#", "page#top") or an address starts no hashtag.
const HASHTAG = /(?<![\p{L}\p{N}_&/])#([\p{L}\p{N}_]+)/gu

/** The hashtags of a text, without the sign. A tag needs a letter: "#1" is a number. */
export function findHashtags(text) {
  return Array.from(text.matchAll(HASHTAG), (match) => match[1]).filter((tag) => /\p{L}/u.test(tag))
}

export function run(input, { unique, sort, sign, separator }) {
  const tags = findHashtags(input).map((tag) => (sign ? `#${tag}` : tag))
  return foundList(tags, { unique, sort }, 'There is no hashtag in this text.').join(separator)
}

export const examples = [
  {
    input:
      'Golden hour at the lake 🌅 #sunset #NoFilter #travel2026\nWe are #1! More at example.com/#top #Sunset #été',
    output: '#sunset\n#NoFilter\n#travel2026\n#été',
  },
  {
    input: '#travel #food #Travel #art',
    options: { sort: true, sign: false, separator: ' ' },
    output: 'art food travel',
  },
  { input: '#b #a #b', options: { unique: false }, output: '#b\n#a\n#b' },
]

export const invalid = ['Issue #42 is fixed in C#.']
