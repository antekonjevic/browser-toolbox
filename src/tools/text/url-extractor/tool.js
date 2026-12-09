import { SORT_FIELD, UNIQUE_FIELD, foundList } from '#lib/text/extract.js'

export const inputLabel = 'Text'
export const outputLabel = 'Links'

export const options = [
  {
    id: 'part',
    type: 'select',
    label: 'List',
    data: [
      { value: 'full', label: 'The full address' },
      { value: 'domain', label: 'Only the domain' },
    ],
    default: 'full',
  },
  UNIQUE_FIELD,
  SORT_FIELD,
]

const CANDIDATE = /\b(?:https?:\/\/|www\.)[^\s<>"'`]+/gi
const count = (text, char) => text.split(char).length - 1

/** The address without the punctuation of the sentence around it. */
function trimUrl(url) {
  let end = url.length
  // A closing bracket belongs to the address only when it was opened there.
  let extra = count(url, ')') - count(url, '(')
  while (end > 0) {
    const last = url[end - 1]
    if ('.,;:!?*]}'.includes(last)) end--
    else if (last === ')' && extra > 0) {
      end--
      extra--
    } else break
  }
  return url.slice(0, end)
}

/** Every web address in a text, with the domain it points to. */
export function findUrls(text) {
  const found = []
  for (const [candidate] of text.matchAll(CANDIDATE)) {
    const url = trimUrl(candidate)
    const address = /^www\./i.test(url) ? `https://${url}` : url
    if (!URL.canParse(address)) continue
    found.push({ url, domain: new URL(address).hostname })
  }
  return found
}

export function run(input, { part, unique, sort }) {
  const items = findUrls(input).map((item) => (part === 'domain' ? item.domain : item.url))
  // Capitals matter in a path, so only identical addresses count as repeats.
  const key = part === 'domain' ? undefined : (item) => item
  return foundList(items, { unique, sort }, 'There is no link in this text.', key).join('\n')
}

export const examples = [
  {
    input:
      'Docs are at https://example.com/docs/start. See also (https://en.wikipedia.org/wiki/URL_(disambiguation)) and www.example.org, or <a href="http://example.com/a?b=1&c=2">this</a>. Again: https://example.com/docs/start',
    output:
      'https://example.com/docs/start\nhttps://en.wikipedia.org/wiki/URL_(disambiguation)\nwww.example.org\nhttp://example.com/a?b=1&c=2',
  },
  {
    input:
      'https://blog.example.com/post/1 and https://Blog.Example.com/post/2, plus www.example.org/about!',
    options: { part: 'domain', sort: true },
    output: 'blog.example.com\nwww.example.org',
  },
  {
    input: 'https://b.example/x https://a.example/y https://b.example/x',
    options: { unique: false },
    output: 'https://b.example/x\nhttps://a.example/y\nhttps://b.example/x',
  },
]

export const invalid = [
  'No links: example.com is written without http, and http:// is empty.',
  'A broken address: http://[oops',
]
