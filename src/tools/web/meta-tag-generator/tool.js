// The <head> tags search engines and browsers read.
import { escapeHtml } from '#lib/markup/escape.js'
import { readWebUrl } from '#lib/net/urls.js'

export const outputLabel = 'HTML'

export const fields = [
  { id: 'title', type: 'text', label: 'Page title', default: '', required: true, wide: true },
  { id: 'description', type: 'textarea', label: 'Description', default: '', rows: 2 },
  { id: 'keywords', type: 'text', label: 'Keywords (comma-separated)', default: '' },
  { id: 'author', type: 'text', label: 'Author', default: '' },
  {
    id: 'canonical',
    type: 'text',
    label: 'Canonical address',
    default: '',
    placeholder: 'https://example.com/page',
  },
  {
    id: 'robots',
    type: 'select',
    label: 'Search engines may',
    data: [
      { value: 'index, follow', label: 'List the page and follow its links' },
      { value: 'noindex, follow', label: 'Follow links, but not list the page' },
      { value: 'index, nofollow', label: 'List the page, but not follow links' },
      { value: 'noindex, nofollow', label: 'Neither' },
    ],
    default: 'index, follow',
  },
  { id: 'themeColor', type: 'color', label: 'Theme color (optional)', default: '' },
  { id: 'charset', type: 'switch', label: 'UTF-8 charset', default: true },
  { id: 'viewport', type: 'switch', label: 'Mobile viewport', default: true },
]

const oneLine = (text) => text.trim().replace(/\s+/g, ' ')
const meta = (name, content) => `<meta name="${name}" content="${escapeHtml(content)}">`

export function build(values) {
  const description = oneLine(values.description)
  const keywords = values.keywords
    .split(',')
    .map((keyword) => keyword.trim())
    .filter(Boolean)
    .join(', ')
  const author = values.author.trim()
  return [
    values.charset && '<meta charset="utf-8">',
    values.viewport && meta('viewport', 'width=device-width, initial-scale=1'),
    `<title>${escapeHtml(oneLine(values.title))}</title>`,
    description && meta('description', description),
    keywords && meta('keywords', keywords),
    author && meta('author', author),
    // "index, follow" is what search engines do anyway, so it needs no tag.
    values.robots !== 'index, follow' && meta('robots', values.robots),
    values.canonical.trim() &&
      `<link rel="canonical" href="${escapeHtml(readWebUrl(values.canonical, 'The canonical address').href)}">`,
    values.themeColor && meta('theme-color', values.themeColor),
  ]
    .filter(Boolean)
    .join('\n')
}

export const examples = [
  {
    values: {
      title: 'Blue Bottle Bakery | Fresh bread in Zagreb',
      description: 'Sourdough, pastries and coffee,\nbaked fresh every morning.',
      canonical: 'https://example.com/',
    },
    output:
      '<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>Blue Bottle Bakery | Fresh bread in Zagreb</title>\n<meta name="description" content="Sourdough, pastries and coffee, baked fresh every morning.">\n<link rel="canonical" href="https://example.com/">',
  },
  {
    values: {
      title: 'Tom & "Jerry" <3',
      keywords: ' cats,mice , ',
      author: 'W. Hanna',
      robots: 'noindex, nofollow',
      themeColor: '#0c8599',
      charset: false,
      viewport: false,
    },
    output:
      '<title>Tom &amp; &quot;Jerry&quot; &lt;3</title>\n<meta name="keywords" content="cats, mice">\n<meta name="author" content="W. Hanna">\n<meta name="robots" content="noindex, nofollow">\n<meta name="theme-color" content="#0c8599">',
  },
]

export const invalid = [{ values: { title: 'x', canonical: 'nope' } }]
