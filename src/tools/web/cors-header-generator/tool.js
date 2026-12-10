// The response headers of cross-origin resource sharing (the Fetch standard).
import { HEADER_FORMAT_FIELD, formatHeaders, readOrigin, words } from '#lib/net/header-formats.js'
import { regexEscape } from '#lib/text/escapes.js'
import { listItems } from '#lib/text/lists.js'
import { ToolError } from '#toolkit/tool-error.js'

export const outputs = [{ id: 'notes', label: 'Worth knowing', wide: true }]
export const outputLabel = 'Headers'

const METHODS = ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE']
// Written here with the logic that compares a request's origin with a list, and
// with an answer to the OPTIONS request. The other formats hold fixed headers.
const COMPARING = ['nginx', 'apache', 'express']
// Chrome forgets a preflight answer after 2 hours whatever the header says; Firefox after 24.
const CHROME_LIMIT = 7200

export const fields = [
  {
    id: 'origins',
    type: 'textarea',
    label: 'Sites that may read the responses (one origin per line, or * for any site)',
    default: '*',
    placeholder: 'https://app.example.com',
    rows: 2,
  },
  {
    id: 'methods',
    type: 'chips',
    label: 'Methods they may use',
    data: METHODS.map((value) => ({ value, label: value })),
    default: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  },
  {
    id: 'headers',
    type: 'text',
    label: 'Request headers they may send',
    default: 'Content-Type, Authorization',
    placeholder: 'Content-Type, Authorization',
  },
  {
    id: 'expose',
    type: 'text',
    label: 'Response headers they may read',
    default: '',
    placeholder: 'X-Total-Count',
  },
  {
    id: 'credentials',
    type: 'switch',
    label: 'Allow cookies and other credentials',
    default: false,
  },
  {
    id: 'maxAge',
    type: 'number',
    label: 'Browsers may remember the answer for (seconds)',
    default: CHROME_LIMIT,
    min: 0,
    max: 86_400,
    integer: true,
    optional: true,
  },
  HEADER_FORMAT_FIELD,
  {
    id: 'answer',
    type: 'switch',
    label: 'Answer the browser’s check (the OPTIONS request) here',
    default: true,
    show: ({ format }) => COMPARING.includes(format),
  },
]

const ANY = '*'
const ONLY_BROWSERS =
  'Only browsers enforce these headers: they do not keep curl or another server away from the API.'
const CHECK_NOTE =
  'Before a request that is not a simple one, the browser sends a check (an OPTIONS request). It needs an answer with a 2xx status that carries these headers: this configuration adds the headers, the answer itself has to come from the server or the application.'
const HEADER_NAME = /^[!#$%&'*+.^_`|~0-9a-z-]+$/i

function readOrigins(text) {
  const items = listItems(text)
  if (items.length === 0) {
    throw new ToolError('Give at least one origin, such as https://app.example.com, or * for any.')
  }
  if (items.includes(ANY)) {
    if (items.length > 1) {
      throw new ToolError('* already means every site: leave it alone, or list the sites.')
    }
    return [ANY]
  }
  const origins = items.map((item) => {
    const origin = readOrigin(item)
    if (!origin) {
      throw new ToolError(
        `“${item}” is not an origin. An origin is a scheme and a host with no path, such as https://app.example.com or http://localhost:3000.`,
      )
    }
    return origin
  })
  return [...new Set(origins)]
}

function readNames(text, what) {
  const names = words(text)
  for (const name of names) {
    if (!HEADER_NAME.test(name)) {
      throw new ToolError(`“${name}” is not the name of a header (in ${what}).`)
    }
  }
  return names
}

const quoted = (value) => `"${value}"`
const js = (value) => `'${value.replace(/[\\']/g, '\\$&')}'`

const NGINX_ANSWER = ['', 'if ($request_method = OPTIONS) {', '    return 204;', '}']
const APACHE_ANSWER = [
  '<IfModule mod_rewrite.c>',
  '  RewriteEngine On',
  '  RewriteCond %{REQUEST_METHOD} =OPTIONS',
  '  RewriteRule ^ - [R=204,L]',
  '</IfModule>',
]

const WRITERS = {
  plain: ({ origins, rest }) =>
    [
      `Access-Control-Allow-Origin: ${origins[0]}`,
      ...(origins.length > 1 ? ['Vary: Origin'] : []),
      ...rest.map(([name, value]) => `${name}: ${value}`),
    ].join('\n'),

  nginx({ origins, rest, answer }) {
    const many = origins.length > 1
    return [
      ...(many
        ? [
            '# In the http block:',
            'map $http_origin $cors_origin {',
            '    default "";',
            ...origins.map((origin) => `    ${quoted(origin)} $http_origin;`),
            '}',
            '',
            '# In the server or location block:',
            'add_header Access-Control-Allow-Origin $cors_origin always;',
            'add_header Vary "Origin" always;',
          ]
        : [`add_header Access-Control-Allow-Origin ${quoted(origins[0])} always;`]),
      ...rest.map(([name, value]) => `add_header ${name} ${quoted(value)} always;`),
      ...(answer ? NGINX_ANSWER : []),
    ].join('\n')
  },

  apache({ origins, rest, answer }) {
    const many = origins.length > 1
    const pattern = origins.map((origin) => regexEscape(origin, { slash: false })).join('|')
    return [
      '<IfModule mod_headers.c>',
      ...(many
        ? [
            `  SetEnvIf Origin "^(${pattern})$" CORS_ORIGIN=$0`,
            '  Header always set Access-Control-Allow-Origin "%{CORS_ORIGIN}e" env=CORS_ORIGIN',
            '  Header always merge Vary "Origin"',
          ]
        : [`  Header always set Access-Control-Allow-Origin ${quoted(origins[0])}`]),
      ...rest.map(([name, value]) => `  Header always set ${name} ${quoted(value)}`),
      '</IfModule>',
      ...(answer ? APACHE_ANSWER : []),
    ].join('\n')
  },

  express({ origins, rest, answer }) {
    const many = origins.length > 1
    const set = (indent) =>
      rest.map(([name, value]) => `${indent}res.setHeader(${js(name)}, ${js(value)})`)
    return [
      ...(many ? [`const allowedOrigins = [${origins.map(js).join(', ')}]`, ''] : []),
      'app.use((req, res, next) => {',
      ...(many
        ? [
            '  const origin = req.headers.origin',
            '  if (allowedOrigins.includes(origin)) {',
            "    res.setHeader('Access-Control-Allow-Origin', origin)",
            ...set('    '),
            '  }',
            "  res.vary('Origin')",
          ]
        : [`  res.setHeader('Access-Control-Allow-Origin', ${js(origins[0])})`, ...set('  ')]),
      ...(answer
        ? ["  if (req.method === 'OPTIONS') {", '    res.sendStatus(204)', '    return', '  }']
        : []),
      '  next()',
      '})',
    ].join('\n')
  },
}

/** The headers as they are, or with the server's logic where this tool writes it. */
function write({ origins, rest, format, answer }) {
  if (format in WRITERS) return WRITERS[format]({ origins, rest, answer })
  return formatHeaders([['Access-Control-Allow-Origin', origins[0]], ...rest], format)
}

export function build({ methods, credentials, maxAge, format, answer, ...values }) {
  const origins = readOrigins(values.origins)
  const fixed = format !== 'plain' && !COMPARING.includes(format)
  if (fixed && origins.length > 1) {
    throw new ToolError(
      'With several origins the server has to compare the origin of each request with the list. This tool writes that for Nginx, Apache and Node.js only: choose one of them, or give a single origin or *.',
    )
  }
  const headers = readNames(values.headers, 'the request headers')
  const expose = readNames(values.expose, 'the response headers')
  if (credentials && origins[0] === ANY) {
    throw new ToolError(
      'Browsers refuse * together with credentials. List the sites that may send cookies instead.',
    )
  }
  if (credentials && [...headers, ...expose].includes(ANY)) {
    throw new ToolError(
      'With credentials, * does not stand for every header: name the headers one by one.',
    )
  }
  const rest = [
    credentials && ['Access-Control-Allow-Credentials', 'true'],
    methods.length > 0 && [
      'Access-Control-Allow-Methods',
      METHODS.filter((method) => methods.includes(method)).join(', '),
    ],
    headers.length > 0 && ['Access-Control-Allow-Headers', headers.join(', ')],
    expose.length > 0 && ['Access-Control-Expose-Headers', expose.join(', ')],
    maxAge !== null && ['Access-Control-Max-Age', String(maxAge)],
  ].filter(Boolean)

  const notes = []
  if (origins[0] === ANY) {
    notes.push(
      'Any website can read these responses in a visitor’s browser. That suits public data; it is wrong for anything a login or a private network protects.',
    )
  } else if (origins.length > 1) {
    notes.push(
      format === 'plain'
        ? 'A response can name one origin only, so the server has to compare the Origin header of each request with your list and answer with the one that asked. The headers shown are for the first; the Nginx, Apache and Node.js versions do the comparing.'
        : 'The server answers with the origin that asked when it is on your list. Vary: Origin keeps a cache from handing one site the answer meant for another.',
    )
  }
  if (credentials) {
    notes.push(
      'Cookies travel only when the page asks for it as well (fetch with credentials: "include"), and a cookie from another site needs SameSite=None; Secure.',
    )
  }
  if (maxAge > CHROME_LIMIT) {
    notes.push(
      `Chrome remembers the answer for 2 hours at most (${CHROME_LIMIT} seconds), Firefox for 24.`,
    )
  }
  if (fixed) notes.push(CHECK_NOTE)
  notes.push(ONLY_BROWSERS)
  return {
    text: write({ origins, rest, format, answer }),
    notes: notes.join(' '),
  }
}
const ANY_NOTE =
  'Any website can read these responses in a visitor’s browser. That suits public data; it is wrong for anything a login or a private network protects.'
const COOKIE_NOTE =
  'Cookies travel only when the page asks for it as well (fetch with credentials: "include"), and a cookie from another site needs SameSite=None; Secure.'
const COMPARE_NOTE =
  'The server answers with the origin that asked when it is on your list. Vary: Origin keeps a cache from handing one site the answer meant for another.'
const TWO = 'https://app.example.com\nhttps://admin.example.com'
const BARE = { methods: [], headers: '', maxAge: null }

export const examples = [
  {
    values: { origins: 'https://app.example.com', credentials: true, expose: 'X-Total-Count' },
    output: {
      text: [
        'Access-Control-Allow-Origin: https://app.example.com',
        'Access-Control-Allow-Credentials: true',
        'Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE',
        'Access-Control-Allow-Headers: Content-Type, Authorization',
        'Access-Control-Expose-Headers: X-Total-Count',
        'Access-Control-Max-Age: 7200',
      ].join('\n'),
      notes: `${COOKIE_NOTE} ${ONLY_BROWSERS}`,
    },
  },
  {
    values: {},
    output: {
      text: [
        'Access-Control-Allow-Origin: *',
        'Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE',
        'Access-Control-Allow-Headers: Content-Type, Authorization',
        'Access-Control-Max-Age: 7200',
      ].join('\n'),
      notes: `${ANY_NOTE} ${ONLY_BROWSERS}`,
    },
  },
  {
    values: { ...BARE, origins: `${TWO}\nhttps://APP.example.com/`, maxAge: 86_400 },
    output: {
      text: [
        'Access-Control-Allow-Origin: https://app.example.com',
        'Vary: Origin',
        'Access-Control-Max-Age: 86400',
      ].join('\n'),
      notes: `A response can name one origin only, so the server has to compare the Origin header of each request with your list and answer with the one that asked. The headers shown are for the first; the Nginx, Apache and Node.js versions do the comparing. Chrome remembers the answer for 2 hours at most (7200 seconds), Firefox for 24. ${ONLY_BROWSERS}`,
    },
  },
  {
    values: { ...BARE, origins: TWO, methods: ['DELETE', 'GET'], format: 'nginx' },
    output: {
      text: [
        '# In the http block:',
        'map $http_origin $cors_origin {',
        '    default "";',
        '    "https://app.example.com" $http_origin;',
        '    "https://admin.example.com" $http_origin;',
        '}',
        '',
        '# In the server or location block:',
        'add_header Access-Control-Allow-Origin $cors_origin always;',
        'add_header Vary "Origin" always;',
        'add_header Access-Control-Allow-Methods "GET, DELETE" always;',
        '',
        'if ($request_method = OPTIONS) {',
        '    return 204;',
        '}',
      ].join('\n'),
      notes: `${COMPARE_NOTE} ${ONLY_BROWSERS}`,
    },
  },
  {
    values: { ...BARE, format: 'nginx', answer: false },
    output: {
      text: 'add_header Access-Control-Allow-Origin "*" always;',
      notes: `${ANY_NOTE} ${ONLY_BROWSERS}`,
    },
  },
  {
    values: { ...BARE, origins: TWO, credentials: true, format: 'apache' },
    output: {
      text: [
        '<IfModule mod_headers.c>',
        '  SetEnvIf Origin "^(https://app\\.example\\.com|https://admin\\.example\\.com)$" CORS_ORIGIN=$0',
        '  Header always set Access-Control-Allow-Origin "%{CORS_ORIGIN}e" env=CORS_ORIGIN',
        '  Header always merge Vary "Origin"',
        '  Header always set Access-Control-Allow-Credentials "true"',
        '</IfModule>',
        '<IfModule mod_rewrite.c>',
        '  RewriteEngine On',
        '  RewriteCond %{REQUEST_METHOD} =OPTIONS',
        '  RewriteRule ^ - [R=204,L]',
        '</IfModule>',
      ].join('\n'),
      notes: `${COMPARE_NOTE} ${COOKIE_NOTE} ${ONLY_BROWSERS}`,
    },
  },
  {
    values: {
      ...BARE,
      origins: 'http://localhost:3000',
      headers: '*',
      format: 'apache',
      answer: false,
    },
    output: {
      text: [
        '<IfModule mod_headers.c>',
        '  Header always set Access-Control-Allow-Origin "http://localhost:3000"',
        '  Header always set Access-Control-Allow-Headers "*"',
        '</IfModule>',
      ].join('\n'),
      notes: ONLY_BROWSERS,
    },
  },
  {
    values: { ...BARE, origins: TWO, headers: 'X-Api-Key', format: 'express' },
    output: {
      text: [
        "const allowedOrigins = ['https://app.example.com', 'https://admin.example.com']",
        '',
        'app.use((req, res, next) => {',
        '  const origin = req.headers.origin',
        '  if (allowedOrigins.includes(origin)) {',
        "    res.setHeader('Access-Control-Allow-Origin', origin)",
        "    res.setHeader('Access-Control-Allow-Headers', 'X-Api-Key')",
        '  }',
        "  res.vary('Origin')",
        "  if (req.method === 'OPTIONS') {",
        '    res.sendStatus(204)',
        '    return',
        '  }',
        '  next()',
        '})',
      ].join('\n'),
      notes: `${COMPARE_NOTE} ${ONLY_BROWSERS}`,
    },
  },
  {
    values: { ...BARE, origins: 'https://app.example.com', credentials: true, format: 'caddy' },
    output: {
      text: [
        'header {',
        '\tAccess-Control-Allow-Origin "https://app.example.com"',
        '\tAccess-Control-Allow-Credentials "true"',
        '}',
      ].join('\n'),
      notes: `${COOKIE_NOTE} ${CHECK_NOTE} ${ONLY_BROWSERS}`,
    },
  },
  {
    values: { ...BARE, methods: ['GET'], format: 'netlify' },
    output: {
      text: '/*\n  Access-Control-Allow-Origin: *\n  Access-Control-Allow-Methods: GET',
      notes: `${ANY_NOTE} ${CHECK_NOTE} ${ONLY_BROWSERS}`,
    },
  },
  {
    values: { ...BARE, origins: 'https://app.example.com', format: 'vercel' },
    output: {
      text: JSON.stringify(
        {
          headers: [
            {
              source: '/(.*)',
              headers: [{ key: 'Access-Control-Allow-Origin', value: 'https://app.example.com' }],
            },
          ],
        },
        null,
        2,
      ),
      notes: `${CHECK_NOTE} ${ONLY_BROWSERS}`,
    },
  },
  {
    values: { ...BARE, maxAge: 0, format: 'express', answer: false },
    output: {
      text: [
        'app.use((req, res, next) => {',
        "  res.setHeader('Access-Control-Allow-Origin', '*')",
        "  res.setHeader('Access-Control-Max-Age', '0')",
        '  next()',
        '})',
      ].join('\n'),
      notes: `${ANY_NOTE} ${ONLY_BROWSERS}`,
    },
  },
]

export const invalid = [
  { values: { origins: '' } },
  { values: { origins: '*\nhttps://app.example.com' } },
  { values: { origins: 'app.example.com' } },
  { values: { origins: 'https://app.example.com/api' } },
  { values: { credentials: true } },
  { values: { origins: 'https://app.example.com', credentials: true, headers: '*' } },
  { values: { origins: 'https://app.example.com', credentials: true, expose: '*' } },
  { values: { headers: 'Content Type: json' } },
  { values: { expose: 'X-Total(Count)' } },
  { values: { origins: TWO, format: 'caddy' } },
  { values: { origins: TWO, format: 'netlify' } },
  { values: { origins: TWO, format: 'vercel' } },
]
