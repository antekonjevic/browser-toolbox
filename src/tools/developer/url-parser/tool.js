import { domainToUnicode } from '#lib/text/punycode.js'
import { ToolError } from '#toolkit/tool-error.js'

export const fields = [
  {
    id: 'url',
    type: 'text',
    label: 'URL',
    default: '',
    required: true,
    wide: true,
    placeholder: 'https://example.com:8080/path/page?name=value#section',
  },
]

export const outputs = [
  { id: 'scheme', label: 'Scheme' },
  { id: 'host', label: 'Host' },
  { id: 'port', label: 'Port' },
  { id: 'path', label: 'Path', wide: true },
  { id: 'query', label: 'Query', wide: true },
  { id: 'fragment', label: 'Fragment' },
  { id: 'username', label: 'User name' },
  { id: 'password', label: 'Password' },
  { id: 'origin', label: 'Origin', wide: true },
]

export const outputLabel = 'Query parameters, decoded'

const DEFAULT_PORTS = { http: 80, https: 443, ws: 80, wss: 443, ftp: 21 }

/** Percent codes read as text; a part with a broken code is shown as it is. */
function decoded(text) {
  try {
    return decodeURIComponent(text)
  } catch {
    return text
  }
}

/** A part as the URL writes it, with what it reads as when that differs. */
const withReading = (written, read) => (read === written ? written : `${written} (${read})`)

function queryPairs(search) {
  return search
    .slice(1)
    .split('&')
    .filter((pair) => pair !== '')
    .map((pair) => {
      const at = pair.indexOf('=')
      const parts = at === -1 ? [pair, ''] : [pair.slice(0, at), pair.slice(at + 1)]
      return parts.map((part) => decoded(part.replace(/\+/g, ' ')))
    })
}

export function build({ url: text }) {
  const trimmed = text.trim()
  const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(trimmed) && !/^[^/?#]+:\d+([/?#]|$)/.test(trimmed)
  let url
  try {
    // "example.com/page" and "//example.com/page" are read as https.
    url = new URL(hasScheme ? trimmed : `https://${trimmed.replace(/^\/\//, '')}`)
  } catch {
    throw new ToolError('This is not a URL. A URL looks like https://example.com/path?name=value.')
  }
  const scheme = url.protocol.slice(0, -1)
  const unicode = domainToUnicode(url.hostname)
  const standard = DEFAULT_PORTS[scheme]
  const pairs = queryPairs(url.search)
  const width = Math.max(0, ...pairs.map(([name]) => name.length))
  return {
    scheme: hasScheme ? scheme : `${scheme} (assumed)`,
    host: url.hostname === '' ? null : withReading(url.hostname, unicode),
    port: url.port !== '' ? url.port : standard ? `${standard} (default)` : null,
    path: url.pathname === '' ? null : withReading(url.pathname, decoded(url.pathname)),
    query: url.search === '' ? null : url.search,
    fragment: url.hash === '' ? null : decoded(url.hash),
    username: url.username === '' ? null : decoded(url.username),
    password: url.password === '' ? null : decoded(url.password),
    origin: url.origin === 'null' ? null : url.origin,
    text:
      pairs.length === 0
        ? 'This URL has no query parameters.'
        : pairs.map(([name, value]) => `${name.padEnd(width)} = ${value}`).join('\n'),
  }
}

export const examples = [
  {
    values: {
      url: 'https://shop.example.com:8443/products/shoes?color=dark%20blue&size=42&sort=price#reviews',
    },
    output: {
      scheme: 'https',
      host: 'shop.example.com',
      port: '8443',
      path: '/products/shoes',
      query: '?color=dark%20blue&size=42&sort=price',
      fragment: '#reviews',
      username: null,
      password: null,
      origin: 'https://shop.example.com:8443',
      text: 'color = dark blue\nsize  = 42\nsort  = price',
    },
  },
  {
    values: { url: 'example.com/search?q=caf%C3%A9+au+lait&page=2' },
    output: {
      scheme: 'https (assumed)',
      host: 'example.com',
      port: '443 (default)',
      path: '/search',
      query: '?q=caf%C3%A9+au+lait&page=2',
      fragment: null,
      username: null,
      password: null,
      origin: 'https://example.com',
      text: 'q    = café au lait\npage = 2',
    },
  },
  {
    values: { url: 'https://ada:s3cr%40t@db.example.com/admin' },
    output: {
      scheme: 'https',
      host: 'db.example.com',
      port: '443 (default)',
      path: '/admin',
      query: null,
      fragment: null,
      username: 'ada',
      password: 's3cr@t',
      origin: 'https://db.example.com',
      text: 'This URL has no query parameters.',
    },
  },
  {
    values: { url: 'https://xn--mnchen-3ya.de/straße?tag=a&tag=b&empty=&flag' },
    output: {
      scheme: 'https',
      host: 'xn--mnchen-3ya.de (münchen.de)',
      port: '443 (default)',
      path: '/stra%C3%9Fe (/straße)',
      query: '?tag=a&tag=b&empty=&flag',
      fragment: null,
      username: null,
      password: null,
      origin: 'https://xn--mnchen-3ya.de',
      text: 'tag   = a\ntag   = b\nempty = \nflag  = ',
    },
  },
  {
    values: { url: 'https://münchen.de/' },
    output: {
      scheme: 'https',
      host: 'xn--mnchen-3ya.de (münchen.de)',
      port: '443 (default)',
      path: '/',
      query: null,
      fragment: null,
      username: null,
      password: null,
      origin: 'https://xn--mnchen-3ya.de',
      text: 'This URL has no query parameters.',
    },
  },
  {
    values: { url: 'http://[2001:db8::1]:3000/status' },
    output: {
      scheme: 'http',
      host: '[2001:db8::1]',
      port: '3000',
      path: '/status',
      query: null,
      fragment: null,
      username: null,
      password: null,
      origin: 'http://[2001:db8::1]:3000',
      text: 'This URL has no query parameters.',
    },
  },
  {
    values: { url: 'localhost:5173/app' },
    output: {
      scheme: 'https (assumed)',
      host: 'localhost',
      port: '5173',
      path: '/app',
      query: null,
      fragment: null,
      username: null,
      password: null,
      origin: 'https://localhost:5173',
      text: 'This URL has no query parameters.',
    },
  },
  {
    values: { url: 'mailto:ada@example.com?subject=Hello%20there' },
    output: {
      scheme: 'mailto',
      host: null,
      port: null,
      path: 'ada@example.com',
      query: '?subject=Hello%20there',
      fragment: null,
      username: null,
      password: null,
      origin: null,
      text: 'subject = Hello there',
    },
  },
  {
    values: { url: 'postgres://app:pw@db.internal:5432/orders?sslmode=require' },
    output: {
      scheme: 'postgres',
      host: 'db.internal',
      port: '5432',
      path: '/orders',
      query: '?sslmode=require',
      fragment: null,
      username: 'app',
      password: 'pw',
      origin: null,
      text: 'sslmode = require',
    },
  },
  {
    values: { url: '//cdn.example.com/lib.js' },
    output: {
      scheme: 'https (assumed)',
      host: 'cdn.example.com',
      port: '443 (default)',
      path: '/lib.js',
      query: null,
      fragment: null,
      username: null,
      password: null,
      origin: 'https://cdn.example.com',
      text: 'This URL has no query parameters.',
    },
  },
  {
    values: { url: 'https://example.com/a%2Fb?x=%zz#%E0%A4%A' },
    includes: { path: '/a%2Fb (/a/b)', fragment: '#%E0%A4%A', text: 'x = %zz' },
  },
  {
    values: { url: 'ftp://files.example.com/pub/readme.txt' },
    includes: { port: '21 (default)', origin: 'ftp://files.example.com' },
  },
  {
    values: { url: 'redis://cache.internal' },
    includes: { host: 'cache.internal', path: null, port: null },
  },
]

export const invalid = [
  { values: { url: 'https://' } },
  { values: { url: 'not a url' } },
  { values: { url: 'https://exa mple.com' } },
  { values: { url: 'http://[::1' } },
]
