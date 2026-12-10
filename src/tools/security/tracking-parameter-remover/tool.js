import { stripTracking } from '#lib/net/tracking-params.js'

export const inputLabel = 'Links or text with links'
export const outputLabel = 'Without tracking parameters'
export const inputHint =
  'Every address that starts with http:// or https:// is cleaned; the rest of the text stays as it is.'

export const options = [
  {
    id: 'fragment',
    type: 'switch',
    label: 'Also remove text-highlight links (#:~:text=)',
    default: false,
  },
]

// An address runs until a space, a quote or a bracket that cannot be part of it.
const ADDRESS = /https?:\/\/[^\s<>"'`\u{201c}\u{201d}]+/giu
// Punctuation at the very end belongs to the sentence, not to the address.
const SENTENCE_END = /[.,;:!?)\]}]+$/

function clean(address, fragment) {
  const hashAt = address.indexOf('#')
  const beforeHash = hashAt === -1 ? address : address.slice(0, hashAt)
  let hash = hashAt === -1 ? '' : address.slice(hashAt)
  if (fragment) {
    // "#heading:~:text=…" keeps its heading; "#:~:text=…" goes altogether.
    const directive = hash.indexOf(':~:')
    if (directive !== -1) hash = directive === 1 ? '' : hash.slice(0, directive)
  }
  const queryAt = beforeHash.indexOf('?')
  if (queryAt === -1) return beforeHash + hash
  const query = stripTracking(beforeHash.slice(queryAt + 1))
  return beforeHash.slice(0, queryAt) + (query === '' ? '' : `?${query}`) + hash
}

export function run(input, { fragment }) {
  return input.replace(ADDRESS, (found) => {
    const end = found.match(SENTENCE_END)?.[0] ?? ''
    const start = found.slice(0, found.length - end.length)
    // Closing brackets stay in the address as far as they close brackets opened in it.
    const open = start.split('(').length - start.split(')').length
    const kept = Math.max(0, Math.min(open, end.match(/^\)*/)[0].length))
    return clean(start + end.slice(0, kept), fragment) + end.slice(kept)
  })
}

export const examples = [
  {
    input:
      'https://example.com/shoes?color=red&utm_source=newsletter&utm_medium=email&fbclid=IwAR2abc',
    output: 'https://example.com/shoes?color=red',
  },
  {
    input: 'https://example.com/?utm_campaign=spring&gclid=abc123',
    output: 'https://example.com/',
  },
  {
    input:
      'Look at this (https://shop.example/item/42?ref=home&igshid=xyz), and this: https://news.example/story?id=7&mc_cid=1#comments.',
    output:
      'Look at this (https://shop.example/item/42?ref=home), and this: https://news.example/story?id=7#comments.',
  },
  {
    input:
      'https://example.com/a?b=1\nhttps://example.com/c?UTM_Source=x&d=%20&e\nnot a link: utm_source=x',
    output: 'https://example.com/a?b=1\nhttps://example.com/c?d=%20&e\nnot a link: utm_source=x',
  },
  {
    input: 'https://en.wikipedia.org/wiki/Rust_(programming_language)?utm_source=chat',
    output: 'https://en.wikipedia.org/wiki/Rust_(programming_language)',
  },
  {
    input:
      '(see https://en.wikipedia.org/wiki/Rust_(programming_language)?utm_source=chat) and https://example.com/a?fbclid=1#History_(early).',
    output:
      '(see https://en.wikipedia.org/wiki/Rust_(programming_language)) and https://example.com/a#History_(early).',
  },
  {
    input: 'https://example.com/page?utm_source=x#:~:text=hello',
    output: 'https://example.com/page#:~:text=hello',
  },
  {
    input:
      'https://example.com/page?utm_source=x#:~:text=hello https://example.com/p#part:~:text=a,b https://example.com/q?x=1#part',
    options: { fragment: true },
    output: 'https://example.com/page https://example.com/p#part https://example.com/q?x=1#part',
  },
  { input: 'Nothing to clean here.', output: 'Nothing to clean here.' },
]

export const invalid = []
