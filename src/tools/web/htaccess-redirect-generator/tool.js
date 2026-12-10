// Redirects for Apache, written as mod_rewrite rules for a .htaccess file.
import { readOrigin } from '#lib/net/header-formats.js'
import { regexEscape } from '#lib/text/escapes.js'
import { listItems } from '#lib/text/lists.js'
import { ToolError } from '#toolkit/tool-error.js'

export const outputLabel = '.htaccess'

export const fields = [
  { id: 'https', type: 'switch', label: 'Send http:// to https://', default: true },
  {
    id: 'proxy',
    type: 'switch',
    label: 'The site is behind a CDN or load balancer',
    default: false,
    show: ({ https }) => https,
  },
  {
    id: 'www',
    type: 'select',
    label: 'www',
    data: [
      { value: 'keep', label: 'Leave as it is' },
      { value: 'remove', label: 'Send www.example.com to example.com' },
      { value: 'add', label: 'Send example.com to www.example.com' },
    ],
    default: 'keep',
  },
  {
    id: 'code',
    type: 'select',
    label: 'Kind of redirect',
    data: [
      { value: '301', label: '301: moved for good (browsers remember it)' },
      { value: '302', label: '302: for now' },
      { value: '307', label: '307: for now, and keep the method' },
      { value: '308', label: '308: for good, and keep the method' },
    ],
    default: '301',
  },
  {
    id: 'pages',
    type: 'textarea',
    label: 'Pages that moved (one per line: the old path, a space, the new address)',
    default: '',
    placeholder: '/old-page /new-page\n/blog/* https://blog.example.com/*\n/page.php?id=5 /five',
  },
  {
    id: 'move',
    type: 'text',
    label: 'Move the whole site to another domain',
    default: '',
    placeholder: 'https://new.example.com',
    wide: true,
  },
]

// A space would end the pattern, so it gets a backslash (mod_rewrite reads no quotes inside quotes).
const pattern = (path) => regexEscape(path, { slash: false }).replace(/ /g, '\\ ')

/**
 * The conditions that hold when the request's query string has every parameter
 * of `query`, in any order and next to any others. Apache compares the query
 * string as it was sent, so the text is taken as written.
 */
function queryConditions(query, old) {
  const parameters = query.split('&').filter(Boolean)
  if (parameters.length === 0) {
    throw new ToolError(`“${old}” has nothing after its ?. Leave the ? out, or name a parameter.`)
  }
  return parameters.map(
    (parameter) =>
      `RewriteCond %{QUERY_STRING} (^|&)${regexEscape(parameter, { slash: false })}(&|$)`,
  )
}

/**
 * One "old new" line as a RewriteRule, with a condition before it for each
 * parameter of the old address. `site` goes before a new address that is only
 * a path.
 */
function pageRule(line, code, site) {
  const parts = line.split(/\s+/)
  if (parts.length !== 2) {
    throw new ToolError(
      `“${line}” needs two parts with a space between them: the old path and the new address. Write a space inside a path as %20.`,
    )
  }
  const [whole, target] = parts
  if (!whole.startsWith('/') || whole.includes('#')) {
    throw new ToolError(
      `“${whole}” is not a path. The old path starts with a slash and has no # part, such as /old-page or /page.php?id=5.`,
    )
  }
  const asked = whole.indexOf('?')
  const old = asked < 0 ? whole : whole.slice(0, asked)
  const conditions = asked < 0 ? [] : queryConditions(whole.slice(asked + 1), whole)
  const folder = old.endsWith('*')
  let path
  try {
    // Apache compares the pattern with the decoded path, without its first slash.
    path = decodeURIComponent(old.slice(1, folder ? -1 : undefined))
  } catch {
    throw new ToolError(`“${old}” has a % that is not followed by two hex digits.`)
  }
  if (path.includes('*')) {
    throw new ToolError(`In “${old}”, the * can only stand at the end, for everything below.`)
  }
  const everything = target.endsWith('*')
  if (everything && !folder) {
    throw new ToolError(
      `“${target}” ends with *, which stands for what the * of the old path matched, and “${old}” has none.`,
    )
  }
  const address = everything ? target.slice(0, -1) : target
  const full = /^https?:\/\/[^\s/?#]/i.test(address) && URL.canParse(address)
  if (!full && !address.startsWith('/')) {
    throw new ToolError(
      `“${target}” is not an address. The new address is a path such as /new-page or a full address such as https://example.com/new-page.`,
    )
  }
  const match = folder ? `^${pattern(path)}(.*)$` : `^${pattern(path.replace(/\/$/, ''))}/?$`
  // In the new address, % and $ would be read as references; NE keeps %20 and # as written.
  const written = (full ? '' : site) + address.replace(/[\\%$]/g, '\\$&') + (everything ? '$1' : '')
  const flags = [
    `R=${code}`,
    'L',
    ...(/[%#]/.test(address) ? ['NE'] : []),
    // Without QSD the old query string would travel on to an address that has none.
    ...(conditions.length > 0 ? ['QSD'] : []),
  ]
  return [...conditions, `RewriteRule ${match} ${written} [${flags.join(',')}]`].join('\n')
}

export function build({ https, proxy, www, code, pages, move }) {
  const flags = `[R=${code},L]`
  const scheme = https ? 'https' : '%{REQUEST_SCHEME}'
  let site = ''
  if (move.trim()) {
    site = readOrigin(move)
    if (!site?.startsWith('http')) {
      throw new ToolError(
        'The new domain is written with its scheme and no path, such as https://new.example.com.',
      )
    }
  }
  const rules = listItems(pages).map((line) => pageRule(line, code, site))
  const blocks = []
  if (www === 'remove') {
    blocks.push([
      '# www.example.com to example.com',
      'RewriteCond %{HTTP_HOST} ^www\\.(.+)$ [NC]',
      `RewriteRule ^ ${scheme}://%1%{REQUEST_URI} ${flags}`,
    ])
  }
  if (www === 'add') {
    blocks.push([
      '# example.com to www.example.com',
      'RewriteCond %{HTTP_HOST} !^www\\. [NC]',
      `RewriteRule ^ ${scheme}://www.%{HTTP_HOST}%{REQUEST_URI} ${flags}`,
    ])
  }
  if (https) {
    blocks.push([
      '# http to https',
      // Behind a proxy the server itself is always reached over http.
      proxy ? 'RewriteCond %{HTTP:X-Forwarded-Proto} !=https' : 'RewriteCond %{HTTPS} !=on',
      `RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} ${flags}`,
    ])
  }
  const moved = rules.length > 0 ? [['# Pages that moved', ...rules]] : []
  if (site) {
    const host = regexEscape(new URL(site).host, { slash: false })
    // The move comes first, and its pages before it: nothing else is reached on the old domain.
    blocks.unshift(...moved, [
      `# The whole site to ${site}`,
      `RewriteCond %{HTTP_HOST} !^${host}$ [NC]`,
      `RewriteRule ^ ${site}%{REQUEST_URI} ${flags}`,
    ])
  } else {
    blocks.push(...moved)
  }
  if (blocks.length === 0) throw new ToolError('Choose at least one redirect.')
  return [['RewriteEngine On'], ...blocks].map((block) => block.join('\n')).join('\n\n')
}

const OFF = { https: false }

export const examples = [
  {
    values: { www: 'remove', pages: '/old-page /new-page\n/blog/* https://blog.example.com/*' },
    output: [
      'RewriteEngine On',
      '',
      '# www.example.com to example.com',
      'RewriteCond %{HTTP_HOST} ^www\\.(.+)$ [NC]',
      'RewriteRule ^ https://%1%{REQUEST_URI} [R=301,L]',
      '',
      '# http to https',
      'RewriteCond %{HTTPS} !=on',
      'RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [R=301,L]',
      '',
      '# Pages that moved',
      'RewriteRule ^old-page/?$ /new-page [R=301,L]',
      'RewriteRule ^blog/(.*)$ https://blog.example.com/$1 [R=301,L]',
    ].join('\n'),
  },
  {
    values: {},
    output: [
      'RewriteEngine On',
      '',
      '# http to https',
      'RewriteCond %{HTTPS} !=on',
      'RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [R=301,L]',
    ].join('\n'),
  },
  {
    values: { proxy: true, www: 'add', code: '308' },
    output: [
      'RewriteEngine On',
      '',
      '# example.com to www.example.com',
      'RewriteCond %{HTTP_HOST} !^www\\. [NC]',
      'RewriteRule ^ https://www.%{HTTP_HOST}%{REQUEST_URI} [R=308,L]',
      '',
      '# http to https',
      'RewriteCond %{HTTP:X-Forwarded-Proto} !=https',
      'RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [R=308,L]',
    ].join('\n'),
  },
  {
    values: { ...OFF, www: 'remove', code: '302' },
    output: [
      'RewriteEngine On',
      '',
      '# www.example.com to example.com',
      'RewriteCond %{HTTP_HOST} ^www\\.(.+)$ [NC]',
      'RewriteRule ^ %{REQUEST_SCHEME}://%1%{REQUEST_URI} [R=302,L]',
    ].join('\n'),
  },
  {
    values: {
      ...OFF,
      pages: [
        '/ /home',
        '/a.b/c+d/ /e',
        '/price%20list.pdf /files/price%20list.pdf',
        '/say%22hi%22 /hi#top',
        '/shop/* /store',
        '/* /all/*',
        '/caf%C3%A9 /cafe?from=$old',
      ].join('\n'),
    },
    output: [
      'RewriteEngine On',
      '',
      '# Pages that moved',
      'RewriteRule ^/?$ /home [R=301,L]',
      'RewriteRule ^a\\.b/c\\+d/?$ /e [R=301,L]',
      'RewriteRule ^price\\ list\\.pdf/?$ /files/price\\%20list.pdf [R=301,L,NE]',
      'RewriteRule ^say"hi"/?$ /hi#top [R=301,L,NE]',
      'RewriteRule ^shop/(.*)$ /store [R=301,L]',
      'RewriteRule ^(.*)$ /all/$1 [R=301,L]',
      'RewriteRule ^café/?$ /cafe?from=\\$old [R=301,L]',
    ].join('\n'),
  },
  {
    values: {
      www: 'remove',
      move: 'https://New.example.com/',
      pages: '/about-us /about\n/press https://press.example.org/',
    },
    output: [
      'RewriteEngine On',
      '',
      '# Pages that moved',
      'RewriteRule ^about-us/?$ https://new.example.com/about [R=301,L]',
      'RewriteRule ^press/?$ https://press.example.org/ [R=301,L]',
      '',
      '# The whole site to https://new.example.com',
      'RewriteCond %{HTTP_HOST} !^new\\.example\\.com$ [NC]',
      'RewriteRule ^ https://new.example.com%{REQUEST_URI} [R=301,L]',
      '',
      '# www.example.com to example.com',
      'RewriteCond %{HTTP_HOST} ^www\\.(.+)$ [NC]',
      'RewriteRule ^ https://%1%{REQUEST_URI} [R=301,L]',
      '',
      '# http to https',
      'RewriteCond %{HTTPS} !=on',
      'RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [R=301,L]',
    ].join('\n'),
  },
  {
    values: {
      ...OFF,
      pages: [
        '/page.php?id=5 /five',
        '/list.php?cat=3&&sort=a+b /shop/three?from=old',
        '/shop/*?ref=mail /store/*',
        '/print?print /printed#top',
      ].join('\n'),
    },
    output: [
      'RewriteEngine On',
      '',
      '# Pages that moved',
      'RewriteCond %{QUERY_STRING} (^|&)id=5(&|$)',
      'RewriteRule ^page\\.php/?$ /five [R=301,L,QSD]',
      'RewriteCond %{QUERY_STRING} (^|&)cat=3(&|$)',
      'RewriteCond %{QUERY_STRING} (^|&)sort=a\\+b(&|$)',
      'RewriteRule ^list\\.php/?$ /shop/three?from=old [R=301,L,QSD]',
      'RewriteCond %{QUERY_STRING} (^|&)ref=mail(&|$)',
      'RewriteRule ^shop/(.*)$ /store/$1 [R=301,L,QSD]',
      'RewriteCond %{QUERY_STRING} (^|&)print(&|$)',
      'RewriteRule ^print/?$ /printed#top [R=301,L,NE,QSD]',
    ].join('\n'),
  },
  {
    values: { ...OFF, move: 'http://localhost:8080', code: '307' },
    output: [
      'RewriteEngine On',
      '',
      '# The whole site to http://localhost:8080',
      'RewriteCond %{HTTP_HOST} !^localhost:8080$ [NC]',
      'RewriteRule ^ http://localhost:8080%{REQUEST_URI} [R=307,L]',
    ].join('\n'),
  },
]

export const invalid = [
  { values: OFF },
  { values: { pages: '/old-page' } },
  { values: { pages: '/old page /new' } },
  { values: { pages: 'old-page /new-page' } },
  { values: { pages: '/old? /new' } },
  { values: { pages: '/old?& /new' } },
  { values: { pages: 'old?id=1 /new' } },
  { values: { pages: '/old#part /new' } },
  { values: { pages: '/100% /new' } },
  { values: { pages: '/a/*/b /new' } },
  { values: { pages: '/old /new/*' } },
  { values: { pages: '/old new-page' } },
  { values: { pages: '/old https://exa%mple.com/' } },
  { values: { pages: '/old ftp://example.com/file' } },
  { values: { move: 'new.example.com' } },
  { values: { move: 'https://new.example.com/shop' } },
  { values: { move: 'ftp://new.example.com' } },
]
