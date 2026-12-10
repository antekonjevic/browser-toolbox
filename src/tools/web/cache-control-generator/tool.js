// The Cache-Control response header (RFC 9111, RFC 5861, RFC 8246).
import { HEADER_FORMAT_FIELD, formatHeaders } from '#lib/net/header-formats.js'
import { ToolError } from '#toolkit/tool-error.js'

export const outputs = [{ id: 'meaning', label: 'What it means', wide: true }]
export const outputLabel = 'Header'

const stored = ({ store }) => store !== 'no-store'
const TIME_HINT = '1h, 30 days or 3600'

export const fields = [
  {
    id: 'store',
    type: 'select',
    label: 'Who may keep a copy',
    data: [
      { value: '', label: 'Browsers and shared caches (the default)' },
      { value: 'public', label: 'Shared caches too, even for signed-in requests (public)' },
      { value: 'private', label: 'Only the visitor’s browser (private)' },
      { value: 'no-store', label: 'Nobody (no-store)' },
    ],
    default: '',
    wide: true,
  },
  {
    id: 'maxAge',
    type: 'text',
    label: 'Fresh for (max-age)',
    default: '1h',
    placeholder: TIME_HINT,
    show: stored,
  },
  {
    id: 'sMaxAge',
    type: 'text',
    label: 'Fresh in shared caches for (s-maxage)',
    default: '',
    placeholder: TIME_HINT,
    show: stored,
  },
  {
    id: 'swr',
    type: 'text',
    label: 'Serve stale while fetching a new copy for (stale-while-revalidate)',
    default: '',
    placeholder: TIME_HINT,
    show: stored,
  },
  {
    id: 'sie',
    type: 'text',
    label: 'Serve stale when the server fails for (stale-if-error)',
    default: '',
    placeholder: TIME_HINT,
    show: stored,
  },
  {
    id: 'noCache',
    type: 'switch',
    label: 'Check with the server before each use (no-cache)',
    default: false,
    show: stored,
  },
  {
    id: 'mustRevalidate',
    type: 'switch',
    label: 'Never use a stale copy (must-revalidate)',
    default: false,
    show: stored,
  },
  {
    id: 'proxyRevalidate',
    type: 'switch',
    label: 'Shared caches never use a stale copy (proxy-revalidate)',
    default: false,
    show: stored,
  },
  {
    id: 'immutable',
    type: 'switch',
    label: 'The file never changes (immutable)',
    default: false,
    show: stored,
  },
  {
    id: 'noTransform',
    type: 'switch',
    label: 'Proxies may not alter the content (no-transform)',
    default: false,
    show: stored,
  },
  { ...HEADER_FORMAT_FIELD, wide: true },
]

const UNITS = [
  ['year', 31_536_000, /^(y|yr|yrs|years?)$/],
  ['week', 604_800, /^(w|wk|wks|weeks?)$/],
  ['day', 86_400, /^(d|days?)$/],
  ['hour', 3600, /^(h|hr|hrs|hours?)$/],
  ['minute', 60, /^(m|min|mins|minutes?)$/],
  ['second', 1, /^(s|sec|secs|seconds?)?$/],
]

/** Seconds from "3600", "1h", "30 days" or "1.5 hours"; null when the field is empty. */
export function readSeconds(text, name) {
  const trimmed = text.trim().toLowerCase()
  if (trimmed === '') return null
  const [, amount, word] = /^(\d+(?:\.\d+)?)\s*([a-z]*)$/.exec(trimmed) ?? []
  const unit = UNITS.find(([, , pattern]) => pattern.test(word ?? '!'))
  const seconds = unit ? Number(amount) * unit[1] : NaN
  if (!Number.isInteger(seconds)) {
    throw new ToolError(
      `${name} is a time such as 3600 (seconds), 5min, 1h, 30 days or 1 year. “${text.trim()}” is not one.`,
    )
  }
  return seconds
}

/** 5400 → "1 hour and 30 minutes". */
export function spellSeconds(seconds) {
  const parts = []
  let rest = seconds
  // Weeks are left out: "30 days" reads better than "4 weeks and 2 days".
  for (const [name, size] of UNITS.filter(([name]) => name !== 'week')) {
    const count = Math.floor(rest / size)
    rest -= count * size
    if (count > 0) parts.push(`${count} ${name}${count === 1 ? '' : 's'}`)
  }
  if (parts.length === 0) return '0 seconds'
  const last = parts.pop()
  return parts.length > 0 ? `${parts.join(', ')} and ${last}` : last
}

const WHO = {
  public:
    'Any cache may keep the response, shared ones such as CDNs included, even when the request was signed in.',
  private: 'Only the visitor’s own browser may keep the response; CDNs and proxies may not.',
}

export function build(values) {
  const { store, format } = values
  if (store === 'no-store') {
    return {
      text: formatHeaders([['Cache-Control', 'no-store']], format),
      meaning:
        'No cache may keep the response: every visit downloads it again. This is the choice for pages with private data.',
    }
  }
  const maxAge = readSeconds(values.maxAge, 'max-age')
  const sMaxAge = readSeconds(values.sMaxAge, 's-maxage')
  const swr = readSeconds(values.swr, 'stale-while-revalidate')
  const sie = readSeconds(values.sie, 'stale-if-error')
  if (store === 'private' && sMaxAge !== null) {
    throw new ToolError(
      's-maxage is for shared caches, and private keeps the response out of them. Use one or the other.',
    )
  }
  if (values.immutable && !maxAge) {
    throw new ToolError(
      'immutable only counts while the response is fresh: give max-age as well, usually 1 year.',
    )
  }

  const directives = []
  const meaning = []
  const add = (directive, sentence) => {
    directives.push(directive)
    meaning.push(sentence)
  }
  if (store) add(store, WHO[store])
  if (maxAge !== null) {
    add(
      `max-age=${maxAge}`,
      maxAge === 0
        ? 'It is stale at once, so a cache checks with the server before each use.'
        : `It is fresh for ${spellSeconds(maxAge)}: for that long it is used without asking the server.`,
    )
  }
  if (sMaxAge !== null) {
    add(
      `s-maxage=${sMaxAge}`,
      `Shared caches such as CDNs count ${spellSeconds(sMaxAge)} as its fresh time instead.`,
    )
  }
  if (values.noCache) {
    add('no-cache', 'A cache may keep it, but must check with the server before each use.')
  }
  if (values.mustRevalidate) {
    add(
      'must-revalidate',
      'Once stale, it is never used without that check, even when the server cannot be reached.',
    )
  }
  if (values.proxyRevalidate) {
    add('proxy-revalidate', 'Shared caches never use it once it is stale.')
  }
  if (values.immutable) {
    add('immutable', 'While fresh, it is not checked even when the visitor reloads the page.')
  }
  if (swr !== null) {
    add(
      `stale-while-revalidate=${swr}`,
      `For ${spellSeconds(swr)} after it goes stale, a cache may still serve it while it fetches a new copy in the background.`,
    )
  }
  if (sie !== null) {
    add(
      `stale-if-error=${sie}`,
      `For ${spellSeconds(sie)} after it goes stale, a cache may serve it when the server answers with an error.`,
    )
  }
  if (values.noTransform) {
    add('no-transform', 'Proxies may not change the content, such as by recompressing pictures.')
  }
  if (directives.length === 0) throw new ToolError('Choose at least one directive.')
  return {
    text: formatHeaders([['Cache-Control', directives.join(', ')]], format),
    meaning: meaning.join(' '),
  }
}

export const examples = [
  {
    values: { store: 'public', maxAge: '1 year', immutable: true },
    output: {
      text: 'Cache-Control: public, max-age=31536000, immutable',
      meaning:
        'Any cache may keep the response, shared ones such as CDNs included, even when the request was signed in. It is fresh for 1 year: for that long it is used without asking the server. While fresh, it is not checked even when the visitor reloads the page.',
    },
  },
  {
    values: {},
    output: {
      text: 'Cache-Control: max-age=3600',
      meaning: 'It is fresh for 1 hour: for that long it is used without asking the server.',
    },
  },
  {
    values: { store: 'no-store', format: 'nginx' },
    includes: { text: 'add_header Cache-Control "no-store" always;' },
  },
  {
    values: { store: 'private', maxAge: '0', mustRevalidate: true, noCache: true },
    output: {
      text: 'Cache-Control: private, max-age=0, no-cache, must-revalidate',
      meaning:
        'Only the visitor’s own browser may keep the response; CDNs and proxies may not. It is stale at once, so a cache checks with the server before each use. A cache may keep it, but must check with the server before each use. Once stale, it is never used without that check, even when the server cannot be reached.',
    },
  },
  {
    values: {
      maxAge: '5 MIN',
      sMaxAge: '1.5h',
      swr: '90',
      sie: '2 days',
      proxyRevalidate: true,
      noTransform: true,
      format: 'apache',
    },
    output: {
      text: '<IfModule mod_headers.c>\n  Header always set Cache-Control "max-age=300, s-maxage=5400, proxy-revalidate, stale-while-revalidate=90, stale-if-error=172800, no-transform"\n</IfModule>',
      meaning:
        'It is fresh for 5 minutes: for that long it is used without asking the server. Shared caches such as CDNs count 1 hour and 30 minutes as its fresh time instead. Shared caches never use it once it is stale. For 1 minute and 30 seconds after it goes stale, a cache may still serve it while it fetches a new copy in the background. For 2 days after it goes stale, a cache may serve it when the server answers with an error. Proxies may not change the content, such as by recompressing pictures.',
    },
  },
  {
    values: { maxAge: '', sMaxAge: '2w' },
    includes: { text: 'Cache-Control: s-maxage=1209600' },
  },
]

export const invalid = [
  { values: { maxAge: '' } },
  { values: { maxAge: 'soon' } },
  { values: { maxAge: '-5' } },
  { values: { maxAge: '1 fortnight' } },
  { values: { maxAge: '1.0001h' } },
  { values: { store: 'private', sMaxAge: '60' } },
  { values: { maxAge: '', immutable: true } },
  { values: { maxAge: '0', immutable: true } },
  { values: { swr: '1h\n2h' } },
]
