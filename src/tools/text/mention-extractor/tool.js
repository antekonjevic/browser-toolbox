import { SORT_FIELD, UNIQUE_FIELD, foundList } from '#lib/text/extract.js'

export const inputLabel = 'Text'
export const outputLabel = 'Mentions'

export const options = [
  UNIQUE_FIELD,
  SORT_FIELD,
  { id: 'sign', type: 'switch', label: 'Keep the @ sign', default: true },
]

// An @ after a letter belongs to an email address. "@name@server" is one
// mention, as written on Mastodon.
const MENTION =
  /(?<![\p{L}\p{N}_.@+-])@([A-Za-z0-9_][A-Za-z0-9_.-]*(?:@[A-Za-z0-9][A-Za-z0-9.-]*)?)/gu

/** The mentions of a text, without the sign and without the full stop of a sentence. */
export function findMentions(text) {
  return Array.from(text.matchAll(MENTION), (match) => match[1].replace(/[.-]+$/, ''))
}

export function run(input, { unique, sort, sign }) {
  const mentions = findMentions(input).map((name) => (sign ? `@${name}` : name))
  return foundList(mentions, { unique, sort }, 'There is no mention in this text.').join('\n')
}

export const examples = [
  {
    input:
      'Thanks @ada_l and @grace.hopper for the review. cc @Ada_L, @linus@mastodon.example. Mail me at me@example.com.',
    output: '@ada_l\n@grace.hopper\n@linus@mastodon.example',
  },
  { input: '@zoe @ben @amy', options: { sort: true, sign: false }, output: 'amy\nben\nzoe' },
  { input: '@a @b @a', options: { unique: false }, output: '@a\n@b\n@a' },
]

export const invalid = ['Send it to me@example.com @ 5 pm.']
