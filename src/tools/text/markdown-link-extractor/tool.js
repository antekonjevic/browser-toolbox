import { marked } from 'marked'
import { UNIQUE_FIELD, foundList } from '#lib/text/extract.js'

export const inputLabel = 'Markdown'
export const outputLabel = 'Links'

export const options = [
  {
    id: 'format',
    type: 'select',
    label: 'List',
    data: [
      { value: 'url', label: 'Addresses only' },
      { value: 'both', label: 'Text and address, tab-separated' },
      { value: 'markdown', label: 'A Markdown list' },
    ],
    default: 'url',
  },
  { id: 'images', type: 'switch', label: 'Include images', default: false },
  UNIQUE_FIELD,
]

/** The links (and images) of a Markdown text in reading order: { text, href, image }. */
export function findLinks(markdown, images = false) {
  const found = []
  marked.walkTokens(marked.lexer(markdown), (token) => {
    if (token.type === 'link' || (images && token.type === 'image')) {
      found.push({ text: token.text, href: token.href, image: token.type === 'image' })
    }
  })
  return found
}

const FORMATS = {
  url: ({ href }) => href,
  both: ({ text, href }) => `${text}\t${href}`,
  markdown: ({ text, href, image }) => `- ${image ? '!' : ''}[${text}](${href})`,
}

export function run(input, { format, images, unique }) {
  const items = findLinks(input, images).map(FORMATS[format])
  // Capitals matter in an address, so only identical entries count as repeats.
  return foundList(
    items,
    { unique, sort: false },
    'There is no link in this text.',
    (item) => item,
  ).join('\n')
}

export const examples = [
  {
    input:
      '# Links\n\nRead the [guide](https://example.com/guide "Guide") and the [API reference][api].\n\n- Plain: https://example.org/plain\n- Again: [the guide](https://example.com/guide)\n\n![Logo](https://example.com/logo.png)\n\n[api]: https://example.com/api\n',
    output: 'https://example.com/guide\nhttps://example.com/api\nhttps://example.org/plain',
  },
  {
    input: 'See [docs](/docs) and ![a chart](chart.png), or mail <team@example.com>.',
    options: { format: 'both', images: true },
    output: 'docs\t/docs\na chart\tchart.png\nteam@example.com\tmailto:team@example.com',
  },
  {
    input: '[One](https://example.com/1) ![Two](two.png) [One](https://example.com/1)',
    options: { format: 'markdown', images: true, unique: false },
    output: '- [One](https://example.com/1)\n- ![Two](two.png)\n- [One](https://example.com/1)',
  },
]

export const invalid = ['A text without links, and `[code](not-a-link)` in code.']
