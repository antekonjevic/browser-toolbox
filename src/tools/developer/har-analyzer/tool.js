// A summary of an HTTP archive (HAR 1.2), the network log browsers export.
import { formatNumber, formatSize } from '#toolkit/format.js'
import { ToolError } from '#toolkit/tool-error.js'

export const MAX_SIZE = 100 * 1024 * 1024
// How many rows the lists of slowest and largest requests have.
const TOP = 10

export const outputs = [
  { id: 'requests', label: 'Requests' },
  { id: 'transferred', label: 'Transferred' },
  { id: 'duration', label: 'From first request to last answer' },
  { id: 'failed', label: 'Failed requests' },
  { id: 'domains', label: 'Domains' },
  { id: 'loaded', label: 'Page loaded after' },
]

/** 85 ms, 1.24 s, 2 min 5 s */
export function formatTime(ms) {
  if (ms < 1000) return `${formatNumber(ms, 0)} ms`
  if (ms < 60_000) return `${formatNumber(ms / 1000, 2)} s`
  return `${Math.floor(ms / 60_000)} min ${Math.round((ms % 60_000) / 1000)} s`
}

// Browsers name the kind of a request in _resourceType; other tools leave the MIME type.
const KINDS = [
  ['Documents', /^document$/, /html/],
  ['Scripts', /^script$/, /javascript|ecmascript/],
  ['Style sheets', /^stylesheet$/, /css/],
  ['Images', /^image$/, /^image\//],
  ['Fonts', /^font$/, /font/],
  ['Media', /^media$/, /^(audio|video)\//],
  [
    'Data (fetch and XHR)',
    /^(xhr|fetch|eventsource|websocket)$/,
    /json|xml|text\/plain|event-stream/,
  ],
]

function kindOf(entry) {
  const named = String(entry._resourceType ?? '').toLowerCase()
  const mime = String(entry.response?.content?.mimeType ?? '').toLowerCase()
  const kind = KINDS.find(([, byName, byMime]) => (named ? byName.test(named) : byMime.test(mime)))
  return kind ? kind[0] : 'Other'
}

const number = (value) => (typeof value === 'number' && value >= 0 ? value : null)

function readEntry(entry) {
  const request = entry.request ?? {}
  const response = entry.response ?? {}
  let host = ''
  try {
    host = new URL(request.url).host
  } catch {
    // A request without a full address still counts.
  }
  const body = number(response.bodySize)
  const headers = number(response.headersSize)
  const start = Date.parse(entry.startedDateTime)
  const time = number(entry.time) ?? 0
  const sensitive = (list, names) =>
    (list ?? []).some((header) => names.includes(String(header.name).toLowerCase()))
  return {
    method: String(request.method ?? 'GET'),
    url: String(request.url ?? ''),
    host,
    status: number(response.status) ?? 0,
    time,
    start: Number.isNaN(start) ? null : start,
    // What went over the network: Chrome says so; otherwise headers and body, or the content.
    size:
      number(response._transferSize) ??
      (body === null ? (number(response.content?.size) ?? 0) : body + (headers ?? 0)),
    kind: kindOf(entry),
    secret:
      sensitive(request.headers, ['authorization', 'cookie', 'x-api-key']) ||
      sensitive(response.headers, ['set-cookie']),
  }
}

const shortUrl = (url) => (url.length > 110 ? `${url.slice(0, 107)}…` : url)
const requestRow = ({ time, status, size, method, url }) => [
  formatTime(time),
  status === 0 ? 'none' : String(status),
  formatSize(size),
  `${method} ${shortUrl(url)}`,
]
const REQUEST_COLUMNS = ['Time', 'Status', 'Size', 'Request']

function grouped(entries, key, label) {
  const groups = new Map()
  for (const entry of entries) {
    const group = groups.get(entry[key]) ?? { count: 0, size: 0, time: 0 }
    group.count++
    group.size += entry.size
    group.time += entry.time
    groups.set(entry[key], group)
  }
  return {
    columns: [label, 'Requests', 'Size', 'Time, added up'],
    rows: [...groups]
      .sort(([, a], [, b]) => b.size - a.size || b.count - a.count)
      .map(([name, { count, size, time }]) => [
        name || '(no address)',
        formatNumber(count),
        formatSize(size),
        formatTime(time),
      ]),
  }
}

/** Everything the page shows for a HAR file given as text. */
export function analyzeHar(text) {
  let har
  try {
    har = JSON.parse(text)
  } catch {
    throw new ToolError('This file is not JSON, so it is not a HAR file.')
  }
  const list = har?.log?.entries
  if (!Array.isArray(list)) {
    throw new ToolError(
      'This JSON is not a HAR file: it has no log.entries list. Export one from the Network tab of your browser’s developer tools.',
    )
  }
  if (list.length === 0) throw new ToolError('This HAR file holds no requests.')
  const entries = list.map((entry) => readEntry(entry ?? {}))
  const started = entries.filter((entry) => entry.start !== null)
  const first = Math.min(...started.map((entry) => entry.start))
  const last = Math.max(...started.map((entry) => entry.start + entry.time))
  // A request that got no answer has status 0.
  const failed = entries.filter((entry) => entry.status === 0 || entry.status >= 400)
  const onLoad = number(har.log.pages?.[0]?.pageTimings?.onLoad)
  const secrets = entries.filter((entry) => entry.secret).length
  const byTime = [...entries].sort((a, b) => b.time - a.time)
  const bySize = [...entries].sort((a, b) => b.size - a.size)
  const tables = [
    {
      id: 'slowest',
      title: `Slowest requests`,
      columns: REQUEST_COLUMNS,
      rows: byTime.slice(0, TOP).map(requestRow),
    },
    {
      id: 'largest',
      title: `Largest requests`,
      columns: REQUEST_COLUMNS,
      rows: bySize.slice(0, TOP).map(requestRow),
    },
    { id: 'kinds', title: 'By type', ...grouped(entries, 'kind', 'Type') },
    { id: 'domains', title: 'By domain', ...grouped(entries, 'host', 'Domain') },
  ]
  if (failed.length > 0) {
    tables.unshift({
      id: 'failed',
      title: 'Failed requests',
      columns: REQUEST_COLUMNS,
      rows: failed.map(requestRow),
    })
  }
  return {
    requests: entries.length,
    transferred: formatSize(entries.reduce((sum, entry) => sum + entry.size, 0)),
    duration: started.length > 0 ? formatTime(last - first) : null,
    failed: failed.length,
    domains: new Set(entries.map((entry) => entry.host).filter(Boolean)).size,
    loaded: onLoad === null ? null : formatTime(onLoad),
    tables,
    note:
      secrets > 0
        ? `${formatNumber(secrets)} of these requests carry cookies, an Authorization header or an API key. Remove them before you share this file.`
        : null,
  }
}

export async function analyzeFile(file) {
  if (file.size > MAX_SIZE) {
    throw new ToolError(
      `This file is ${formatSize(file.size)}; the limit is ${formatSize(MAX_SIZE)}. Export fewer requests, or without response bodies.`,
    )
  }
  return { name: file.name, ...analyzeHar(await file.text()) }
}
