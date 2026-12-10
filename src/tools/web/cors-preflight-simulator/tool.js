// What a browser does with a cross-origin request (the CORS protocol of the Fetch standard).
import { readOrigin } from '#lib/net/header-formats.js'
import { listItems } from '#lib/text/lists.js'
import { ToolError } from '#toolkit/tool-error.js'

export const outputs = [
  { id: 'preflight', label: 'Preflight request' },
  { id: 'verdict', label: 'Result' },
  { id: 'why', label: 'Why', wide: true },
]
export const outputLabel = 'What the browser sends first'

const METHODS = ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE']

export const fields = [
  {
    id: 'origin',
    type: 'text',
    label: 'The page’s origin',
    default: 'https://app.example.com',
    placeholder: 'https://app.example.com',
    required: true,
  },
  {
    id: 'url',
    type: 'text',
    label: 'The address its script calls',
    default: 'https://api.example.com/items',
    placeholder: 'https://api.example.com/items',
    required: true,
  },
  {
    id: 'method',
    type: 'select',
    label: 'Method',
    data: METHODS.map((value) => ({ value, label: value })),
    default: 'POST',
  },
  {
    id: 'credentials',
    type: 'switch',
    label: 'With cookies (credentials: "include")',
    default: false,
  },
  {
    id: 'headers',
    type: 'textarea',
    label: 'Request headers the script sets (one per line)',
    default: 'Content-Type: application/json',
    placeholder: 'Content-Type: application/json',
    rows: 2,
  },
  {
    id: 'response',
    type: 'textarea',
    label: 'Response headers of the server',
    default: [
      'Access-Control-Allow-Origin: https://app.example.com',
      'Access-Control-Allow-Methods: GET, POST',
      'Access-Control-Allow-Headers: Content-Type',
    ].join('\n'),
    placeholder: 'Access-Control-Allow-Origin: https://app.example.com',
    rows: 4,
  },
  {
    id: 'actual',
    type: 'textarea',
    label: 'Response headers of the real request, if they differ from the OPTIONS answer',
    default: '',
    placeholder: 'Empty: the same headers. An error page often has none: Content-Type: text/html',
    rows: 2,
  },
]

const SIMPLE_METHODS = ['GET', 'HEAD', 'POST']
const FORM_TYPES = ['application/x-www-form-urlencoded', 'multipart/form-data', 'text/plain']
// Headers the browser writes itself; a script that sets one is ignored.
const FORBIDDEN = [
  'accept-charset',
  'accept-encoding',
  'access-control-request-headers',
  'access-control-request-method',
  'connection',
  'content-length',
  'cookie',
  'cookie2',
  'date',
  'dnt',
  'expect',
  'host',
  'keep-alive',
  'origin',
  'referer',
  'set-cookie',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
  'via',
]
const HEADER_NAME = /^[!#$%&'*+.^_`|~0-9a-z-]+$/i
// What the value of a "simple" header may not hold: control characters other
// than a tab, and these signs.
const UNSAFE_SIGNS = '"():<>?@[\\]{}'
const hasUnsafeByte = (value) =>
  [...value].some((char) => {
    const code = char.charCodeAt(0)
    return (code < 0x20 && code !== 0x09) || code === 0x7f || UNSAFE_SIGNS.includes(char)
  })
// One value of a "simple" header may be this long, and all of them together that long.
const VALUE_LIMIT = 128
const TOTAL_LIMIT = 1024

const size = (text) => new TextEncoder().encode(text).length

/** Whether a header is one a plain HTML form could send too (CORS-safelisted). */
function isSimple({ name, value }) {
  if (size(value) > VALUE_LIMIT) return false
  switch (name) {
    case 'accept':
      return !hasUnsafeByte(value)
    case 'accept-language':
    case 'content-language':
      return /^[0-9A-Za-z *,.;=-]*$/.test(value)
    case 'content-type':
      return !hasUnsafeByte(value) && FORM_TYPES.includes(value.split(';')[0].trim().toLowerCase())
    case 'range':
      return /^bytes=\d+-\d*$/.test(value)
    default:
      return false
  }
}

/** Lines of "Name: value" as a list of { name (lower case), shown, value }. */
function readHeaders(text, what) {
  const headers = []
  for (const line of listItems(text)) {
    // A pasted response starts with its status line.
    if (/^HTTP\/[\d.]+ /i.test(line)) continue
    const colon = line.indexOf(':')
    const shown = (colon < 0 ? line : line.slice(0, colon)).trim()
    if (!HEADER_NAME.test(shown)) {
      throw new ToolError(
        `“${line}” in ${what} is not a header. A header is a name, a colon and a value, such as Content-Type: application/json.`,
      )
    }
    const value = colon < 0 ? '' : line.slice(colon + 1).trim()
    headers.push({ name: shown.toLowerCase(), shown, value })
  }
  return headers
}

function readRequestHeaders(text) {
  const headers = readHeaders(text, 'the request headers')
  for (const { name, shown } of headers) {
    if (FORBIDDEN.includes(name) || /^(proxy|sec)-/.test(name)) {
      throw new ToolError(
        `A script cannot set the ${shown} header: the browser writes it itself. Leave it out${name === 'cookie' ? ', and switch on cookies instead' : ''}.`,
      )
    }
  }
  return headers
}

/** The values of one response header, with comma-separated lists taken apart. */
const listed = (response, name) =>
  response
    .filter((header) => header.name === name)
    .flatMap((header) => header.value.split(','))
    .map((item) => item.trim())
    .filter(Boolean)

/** Why the response does not let this origin read it, or null when it does. */
function originProblem(response, origin, credentials) {
  const allowed = response.filter((header) => header.name === 'access-control-allow-origin')
  if (allowed.length === 0) {
    return 'The response has no Access-Control-Allow-Origin header.'
  }
  const [{ value }] = allowed
  if (allowed.length > 1 || /[\s,]/.test(value)) {
    return 'Access-Control-Allow-Origin names more than one origin, and it can hold only one: the server has to answer with the origin that asked.'
  }
  if (value === '*') {
    if (!credentials) return null
    return `Access-Control-Allow-Origin is *, and a request with cookies needs the exact origin, ${origin}.`
  }
  if (value !== origin) {
    const close = readOrigin(value) === origin
    return `Access-Control-Allow-Origin is ${value}, not the page’s origin ${origin}.${close ? ' It has to match letter for letter: lower case, and no slash at the end.' : ''}`
  }
  if (credentials && !listed(response, 'access-control-allow-credentials').includes('true')) {
    return 'A request with cookies also needs Access-Control-Allow-Credentials: true.'
  }
  return null
}

// The standard keeps Authorization out of the *. Chromium 159, Firefox 159 and
// WebKit 27.2 were tried with it in December 2026, and none of them does.
const STAR_AUTHORIZATION =
  'Access-Control-Allow-Headers does not list Authorization, and by the standard its * never stands for that header. Chrome, Firefox and Safari let the request through all the same. Name Authorization in the header and it holds whatever a browser does.'
const TOLERATED = 'Allowed, against the standard'

/** Why the answer to the preflight does not cover the request, or null when it does. */
function preflightProblem(response, { method, unsafe, credentials }) {
  const methods = listed(response, 'access-control-allow-methods')
  const headers = listed(response, 'access-control-allow-headers').map((name) => name.toLowerCase())
  const star = (list) => list.includes('*') && !credentials
  const starNote = (list) =>
    list.includes('*') ? ' The * there does not count for a request with cookies.' : ''
  if (!SIMPLE_METHODS.includes(method) && !methods.includes(method) && !star(methods)) {
    return `Access-Control-Allow-Methods does not list ${method}.${starNote(methods)}`
  }
  const missing = unsafe.filter(
    ({ name }) =>
      !headers.includes(name) &&
      // Authorization always has to be named.
      !(star(headers) && name !== 'authorization'),
  )
  // With a *, only Authorization can still be missing.
  if (missing.length > 0 && star(headers)) return STAR_AUTHORIZATION
  if (missing.length > 0) {
    const named = missing.map(({ shown }) => shown).join(' and ')
    return `Access-Control-Allow-Headers does not list ${named}.${starNote(headers)}`
  }
  return null
}

const verdict = (problem) => (problem ? 'Blocked' : 'Allowed')

const isLocal = (host) =>
  host === 'localhost' || host.endsWith('.localhost') || host === '127.0.0.1' || host === '[::1]'

/** The address a script calls: http or https, and localhost counts. */
function readAddress(text) {
  const trimmed = text.trim()
  if (/^https?:\/\/[^\s/?#]/i.test(trimmed) && URL.canParse(trimmed)) return new URL(trimmed)
  throw new ToolError(
    'The address the script calls is a full web address, such as https://api.example.com/items or http://localhost:8080/items.',
  )
}

export function build(values) {
  const { method, credentials } = values
  const origin = readOrigin(values.origin)
  if (!origin) {
    throw new ToolError(
      'The page’s origin is a scheme and a host with no path, such as https://app.example.com or http://localhost:3000.',
    )
  }
  const url = readAddress(values.url)
  const request = readRequestHeaders(values.headers)
  const response = readHeaders(values.response, 'the response headers')
  // The answer to the real request: often an error page that has lost the headers.
  const real = values.actual.trim()
    ? readHeaders(values.actual, 'the response headers of the real request')
    : response
  const path = url.pathname + url.search
  const sent = (lines) => [...lines].join('\n')
  const own = request.map(({ shown, value }) => `${shown}: ${value}`)

  if (url.origin === origin) {
    return {
      preflight: 'Not sent',
      verdict: 'Allowed',
      why: 'The page and the address have the same origin, so CORS does not come into it: the script reads the answer whatever these headers say.',
      text: sent([
        `${method} ${path} HTTP/1.1`,
        `Host: ${url.host}`,
        // Same-origin GET and HEAD requests go without an Origin header.
        ...(method === 'GET' || method === 'HEAD' ? [] : [`Origin: ${origin}`]),
        ...own,
      ]),
    }
  }
  if (origin.startsWith('https:') && url.protocol === 'http:' && !isLocal(url.hostname)) {
    return {
      preflight: 'Not sent',
      verdict: 'Blocked',
      why: 'A page on https cannot call an http address at all: the browser stops it as mixed content before CORS comes into it.',
      text: '',
    }
  }

  const simple = request.filter(isSimple)
  const tooMuch = simple.reduce((sum, { value }) => sum + size(value), 0) > TOTAL_LIMIT
  const unsafe = tooMuch ? request : request.filter((header) => !isSimple(header))
  const reasons = [
    ...(SIMPLE_METHODS.includes(method) ? [] : [`${method} is not GET, HEAD or POST`]),
    ...unsafe.map(({ name, shown, value }) =>
      name === 'content-type' && value
        ? `the Content-Type ${value} is not one a plain form can send`
        : `the ${shown} header is not one a plain form can send`,
    ),
  ]
  const blocked = originProblem(real, origin, credentials)

  if (reasons.length === 0) {
    return {
      preflight: 'Not sent',
      verdict: verdict(blocked),
      why: [
        'No preflight: this is a “simple” request, one a plain HTML form could make too.',
        blocked
          ? `${blocked} The request still reaches the server and is carried out; the browser only keeps the answer from the script.`
          : canRead(real),
      ].join(' '),
      text: sent([`${method} ${path} HTTP/1.1`, `Host: ${url.host}`, `Origin: ${origin}`, ...own]),
    }
  }

  const names = [...new Set(unsafe.map(({ name }) => name))].sort()
  const asked = `The browser asks first with an OPTIONS request, because ${reasons.join(' and ')}.`
  const refused =
    originProblem(response, origin, credentials) ??
    preflightProblem(response, { method, unsafe, credentials })
  const tolerated = refused === STAR_AUTHORIZATION
  const [age] = listed(response, 'access-control-max-age')
  const remembered = `for ${/^\d+$/.test(age ?? '') ? age : '5'} seconds`
  const passed = tolerated
    ? `${STAR_AUTHORIZATION} The browser remembers the answer ${remembered}.`
    : `The answer covers it, as long as the server answers OPTIONS with a status from 200 to 299, and the browser remembers that ${remembered}.`
  const stopped = refused && !tolerated
  return {
    preflight: 'Sent',
    verdict: stopped || blocked ? 'Blocked' : tolerated ? TOLERATED : 'Allowed',
    why: stopped
      ? `${asked} ${refused} The real request is never sent.`
      : `${asked} ${passed} Then the real request goes out. ${
          blocked
            ? `Its answer is checked as well, and fails: ${blocked} The server has carried the request out by then; the browser only keeps the answer from the script.`
            : canRead(real)
        }`,
    text: sent([
      `OPTIONS ${path} HTTP/1.1`,
      `Host: ${url.host}`,
      `Origin: ${origin}`,
      `Access-Control-Request-Method: ${method}`,
      ...(names.length > 0 ? [`Access-Control-Request-Headers: ${names.join(',')}`] : []),
    ]),
  }
}

/** What the script gets to see of an answer it may read. */
function canRead(response) {
  const exposed = listed(response, 'access-control-expose-headers')
  return exposed.length > 0
    ? `The script can read the answer, and of its headers the basic ones and ${exposed.join(', ')}.`
    : 'The script can read the answer, and of its headers only the basic ones such as Content-Type; name others in Access-Control-Expose-Headers.'
}

const READ =
  'The script can read the answer, and of its headers only the basic ones such as Content-Type; name others in Access-Control-Expose-Headers.'

export const examples = [
  {
    values: {},
    output: {
      preflight: 'Sent',
      verdict: 'Allowed',
      why: `The browser asks first with an OPTIONS request, because the Content-Type application/json is not one a plain form can send. The answer covers it, as long as the server answers OPTIONS with a status from 200 to 299, and the browser remembers that for 5 seconds. Then the real request goes out. ${READ}`,
      text: [
        'OPTIONS /items HTTP/1.1',
        'Host: api.example.com',
        'Origin: https://app.example.com',
        'Access-Control-Request-Method: POST',
        'Access-Control-Request-Headers: content-type',
      ].join('\n'),
    },
  },
  {
    values: {
      method: 'DELETE',
      url: 'https://api.example.com/items/7?hard=1',
      headers: 'Authorization: Bearer abc\nX-Request-Id',
      response:
        'HTTP/1.1 204 No Content\nAccess-Control-Allow-Origin: *\nAccess-Control-Allow-Headers: *',
    },
    output: {
      preflight: 'Sent',
      verdict: 'Blocked',
      why: 'The browser asks first with an OPTIONS request, because DELETE is not GET, HEAD or POST and the Authorization header is not one a plain form can send and the X-Request-Id header is not one a plain form can send. Access-Control-Allow-Methods does not list DELETE. The real request is never sent.',
      text: [
        'OPTIONS /items/7?hard=1 HTTP/1.1',
        'Host: api.example.com',
        'Origin: https://app.example.com',
        'Access-Control-Request-Method: DELETE',
        'Access-Control-Request-Headers: authorization,x-request-id',
      ].join('\n'),
    },
  },
  {
    values: {
      headers: 'Authorization: Bearer abc',
      response: 'Access-Control-Allow-Origin: *\nAccess-Control-Allow-Headers: *',
    },
    output: {
      preflight: 'Sent',
      verdict: 'Allowed, against the standard',
      why: `The browser asks first with an OPTIONS request, because the Authorization header is not one a plain form can send. Access-Control-Allow-Headers does not list Authorization, and by the standard its * never stands for that header. Chrome, Firefox and Safari let the request through all the same. Name Authorization in the header and it holds whatever a browser does. The browser remembers the answer for 5 seconds. Then the real request goes out. ${READ}`,
      text: [
        'OPTIONS /items HTTP/1.1',
        'Host: api.example.com',
        'Origin: https://app.example.com',
        'Access-Control-Request-Method: POST',
        'Access-Control-Request-Headers: authorization',
      ].join('\n'),
    },
  },
  {
    values: { actual: 'HTTP/1.1 500 Internal Server Error\nContent-Type: text/html' },
    output: {
      preflight: 'Sent',
      verdict: 'Blocked',
      why: 'The browser asks first with an OPTIONS request, because the Content-Type application/json is not one a plain form can send. The answer covers it, as long as the server answers OPTIONS with a status from 200 to 299, and the browser remembers that for 5 seconds. Then the real request goes out. Its answer is checked as well, and fails: The response has no Access-Control-Allow-Origin header. The server has carried the request out by then; the browser only keeps the answer from the script.',
      text: [
        'OPTIONS /items HTTP/1.1',
        'Host: api.example.com',
        'Origin: https://app.example.com',
        'Access-Control-Request-Method: POST',
        'Access-Control-Request-Headers: content-type',
      ].join('\n'),
    },
  },
  {
    values: {
      actual:
        'Access-Control-Allow-Origin: https://app.example.com\nAccess-Control-Expose-Headers: ETag',
    },
    includes: {
      verdict: 'Allowed',
      why: 'The browser asks first with an OPTIONS request, because the Content-Type application/json is not one a plain form can send. The answer covers it, as long as the server answers OPTIONS with a status from 200 to 299, and the browser remembers that for 5 seconds. Then the real request goes out. The script can read the answer, and of its headers the basic ones and ETag.',
    },
  },
  {
    values: {
      method: 'GET',
      headers: '',
      response: '',
      actual: 'Access-Control-Allow-Origin: *',
    },
    output: {
      preflight: 'Not sent',
      verdict: 'Allowed',
      why: `No preflight: this is a “simple” request, one a plain HTML form could make too. ${READ}`,
      text: 'GET /items HTTP/1.1\nHost: api.example.com\nOrigin: https://app.example.com',
    },
  },
  {
    values: { method: 'GET', headers: '', response: '' },
    output: {
      preflight: 'Not sent',
      verdict: 'Blocked',
      why: 'No preflight: this is a “simple” request, one a plain HTML form could make too. The response has no Access-Control-Allow-Origin header. The request still reaches the server and is carried out; the browser only keeps the answer from the script.',
      text: 'GET /items HTTP/1.1\nHost: api.example.com\nOrigin: https://app.example.com',
    },
  },
  {
    values: {
      headers: 'Content-Type: text/plain; charset=utf-8\nAccept: application/json',
      response:
        'access-control-allow-origin: *\nAccess-Control-Expose-Headers: X-Total-Count, ETag',
    },
    output: {
      preflight: 'Not sent',
      verdict: 'Allowed',
      why: 'No preflight: this is a “simple” request, one a plain HTML form could make too. The script can read the answer, and of its headers the basic ones and X-Total-Count, ETag.',
      text: [
        'POST /items HTTP/1.1',
        'Host: api.example.com',
        'Origin: https://app.example.com',
        'Content-Type: text/plain; charset=utf-8',
        'Accept: application/json',
      ].join('\n'),
    },
  },
  {
    values: { url: 'https://app.example.com/api', method: 'PUT', response: '' },
    output: {
      preflight: 'Not sent',
      verdict: 'Allowed',
      why: 'The page and the address have the same origin, so CORS does not come into it: the script reads the answer whatever these headers say.',
      text: 'PUT /api HTTP/1.1\nHost: app.example.com\nOrigin: https://app.example.com\nContent-Type: application/json',
    },
  },
  {
    values: { url: 'http://api.example.com/items' },
    output: {
      preflight: 'Not sent',
      verdict: 'Blocked',
      why: 'A page on https cannot call an http address at all: the browser stops it as mixed content before CORS comes into it.',
      text: '',
    },
  },
]

export const invalid = [
  { values: { origin: 'app.example.com' } },
  { values: { origin: 'https://app.example.com/page' } },
  { values: { url: '/items' } },
  { values: { url: 'ftp://api.example.com/items' } },
  { values: { url: 'https://api.exa mple.com/items' } },
  { values: { headers: 'Cookie: a=1' } },
  { values: { headers: 'Sec-Fetch-Mode: cors' } },
  { values: { headers: 'Host: example.com' } },
  { values: { headers: 'Content Type: application/json' } },
  { values: { response: 'Access-Control-Allow-Origin https://app.example.com' } },
  { values: { actual: 'Access-Control-Allow-Origin https://app.example.com' } },
]
