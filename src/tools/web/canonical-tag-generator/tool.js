// rel="canonical": the one address of a page that search engines should index.
import { escapeHtml } from '#lib/markup/escape.js'
import { stripTracking } from '#lib/net/tracking-params.js'
import { readWebUrl } from '#lib/net/urls.js'

export const outputLabel = 'Tag'

export const fields = [
  {
    id: 'url',
    type: 'text',
    label: 'Address of the page',
    default: '',
    placeholder: 'https://www.example.com/page/?utm_source=newsletter',
    required: true,
    wide: true,
  },
  { id: 'https', type: 'switch', label: 'Always https://', default: true },
  {
    id: 'index',
    type: 'switch',
    label: 'Drop index.html and index.php at the end',
    default: true,
  },
  {
    id: 'www',
    type: 'select',
    label: 'www',
    data: [
      { value: 'keep', label: 'Leave as it is' },
      { value: 'remove', label: 'Without www' },
      { value: 'add', label: 'With www' },
    ],
    default: 'keep',
  },
  {
    id: 'slash',
    type: 'select',
    label: 'Slash at the end',
    data: [
      { value: 'keep', label: 'Leave as it is' },
      { value: 'remove', label: 'Without' },
      { value: 'add', label: 'With (not after a file name)' },
    ],
    default: 'keep',
  },
  {
    id: 'query',
    type: 'select',
    label: 'The part after the ?',
    data: [
      { value: 'tracking', label: 'Drop tracking parameters such as utm_source' },
      { value: 'all', label: 'Drop all of it' },
      { value: 'keep', label: 'Keep all of it' },
    ],
    default: 'tracking',
  },
  { id: 'lower', type: 'switch', label: 'Lower-case the path', default: false },
  {
    id: 'format',
    type: 'select',
    label: 'Write as',
    data: [
      { value: 'html', label: 'HTML tag, for the <head>' },
      { value: 'header', label: 'HTTP Link header, for PDFs and other files' },
    ],
    default: 'html',
    wide: true,
  },
]

// An address made of numbers has no www.
const isNamed = (host) => !/^[\d.]+$/.test(host) && !host.startsWith('[')

function tidyPath(pathname, { index, lower, slash }) {
  let path = pathname
  if (index) path = path.replace(/\/index\.(html?|php)$/i, '/')
  if (lower) path = path.toLowerCase()
  if (slash === 'remove' && path.length > 1) path = path.replace(/\/$/, '')
  // "/page" gets a slash; "/file.pdf" is a file.
  if (slash === 'add' && !/(\/|\.[a-z0-9]+)$/i.test(path)) path += '/'
  return path
}

/** The address as it should be indexed. */
export function canonical({ url: text, https, www, query, ...rest }) {
  const url = readWebUrl(text, 'The address', { addScheme: true })
  if (https) url.protocol = 'https:'
  if (www === 'remove') url.hostname = url.hostname.replace(/^www\./, '')
  if (www === 'add' && isNamed(url.hostname) && !url.hostname.startsWith('www.')) {
    url.hostname = `www.${url.hostname}`
  }
  url.pathname = tidyPath(url.pathname, rest)
  if (query === 'all') url.search = ''
  if (query === 'tracking') url.search = stripTracking(url.search.slice(1))
  // A fragment and a login never belong in a canonical address.
  url.hash = ''
  url.username = ''
  url.password = ''
  // A "?" with nothing after it would stay in the address.
  return url.search === '' ? url.href.replace(/\?$/, '') : url.href
}

export function build(values) {
  const address = canonical(values)
  return values.format === 'header'
    ? `Link: <${address}>; rel="canonical"`
    : `<link rel="canonical" href="${escapeHtml(address)}">`
}

export const examples = [
  {
    values: {
      url: 'http://www.Example.com/Shoes/index.html?utm_source=newsletter&color=red&fbclid=abc#reviews',
      www: 'remove',
    },
    output: '<link rel="canonical" href="https://example.com/Shoes/?color=red">',
  },
  {
    values: { url: 'example.com/page?a=1&b=2' },
    output: '<link rel="canonical" href="https://example.com/page?a=1&amp;b=2">',
  },
  {
    values: {
      url: 'https://example.com/Blog/Post/?utm_medium=email',
      slash: 'remove',
      lower: true,
    },
    output: '<link rel="canonical" href="https://example.com/blog/post">',
  },
  {
    values: { url: 'https://example.com/?', slash: 'remove' },
    output: '<link rel="canonical" href="https://example.com/">',
  },
  {
    values: { url: 'https://example.com/blog/post?page=2', slash: 'add', www: 'add', query: 'all' },
    output: '<link rel="canonical" href="https://www.example.com/blog/post/">',
  },
  {
    values: {
      url: 'http://user:secret@www.example.com:8080/files/Guide.PDF?utm_source=x',
      https: false,
      slash: 'add',
      www: 'add',
      query: 'keep',
      index: false,
      format: 'header',
    },
    output: 'Link: <http://www.example.com:8080/files/Guide.PDF?utm_source=x>; rel="canonical"',
  },
  {
    values: { url: 'http://192.168.1.10/index.php', www: 'add', https: false, slash: 'add' },
    output: '<link rel="canonical" href="http://192.168.1.10/">',
  },
  {
    values: { url: 'https://example.com/caf\u{e9}/index.htm?q=a b', index: false },
    output: '<link rel="canonical" href="https://example.com/caf%C3%A9/index.htm?q=a%20b">',
  },
]

export const invalid = [
  { values: { url: '/page' } },
  { values: { url: 'ftp://example.com/file' } },
  { values: { url: 'https://exa mple.com/' } },
]
