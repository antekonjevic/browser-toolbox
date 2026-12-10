// robots.txt files (RFC 9309): which paths crawlers are asked to stay out of.
import { listItems } from '#lib/text/lists.js'
import { readWebUrl } from '#lib/net/urls.js'
import { ToolError } from '#toolkit/tool-error.js'

export const outputLabel = 'robots.txt'

// Crawlers that collect pages to train AI models, by the names their operators publish.
export const AI_CRAWLERS = [
  'GPTBot',
  'ClaudeBot',
  'CCBot',
  'Google-Extended',
  'Applebot-Extended',
  'Bytespider',
  'Meta-ExternalAgent',
  'PerplexityBot',
  'Amazonbot',
]

export const fields = [
  {
    id: 'access',
    type: 'segmented',
    label: 'Crawlers may visit',
    data: [
      { value: 'all', label: 'Everything' },
      { value: 'none', label: 'Nothing' },
    ],
    default: 'all',
  },
  { id: 'blockAi', type: 'switch', label: 'Block AI training crawlers', default: false },
  {
    id: 'disallow',
    type: 'textarea',
    label: 'Paths to block (one per line)',
    default: '',
    placeholder: '/admin/\n/cart',
    show: (values) => values.access === 'all',
  },
  {
    id: 'allow',
    type: 'textarea',
    label: 'Exceptions to allow (one per line)',
    default: '',
    placeholder: '/admin/help/',
  },
  {
    id: 'crawlDelay',
    type: 'number',
    label: 'Crawl delay',
    default: null,
    min: 1,
    max: 3600,
    integer: true,
    suffix: ' s',
    optional: true,
  },
  {
    id: 'sitemap',
    type: 'text',
    label: 'Sitemap address',
    default: '',
    placeholder: 'https://example.com/sitemap.xml',
  },
]

function paths(text, name) {
  return listItems(text).map((path) => {
    if (!/^[/*]/.test(path) || /\s/.test(path)) {
      throw new ToolError(
        `${name}: “${path}” is not a path. A path starts with / and has no spaces, such as /admin/.`,
      )
    }
    return path
  })
}

export function build({ access, blockAi, disallow, allow, crawlDelay, sitemap }) {
  const blocked = access === 'none' ? ['/'] : paths(disallow, 'Paths to block')
  const everyone = [
    'User-agent: *',
    // An empty Disallow is the classic way to say "nothing is off limits".
    ...(blocked.length > 0 ? blocked.map((path) => `Disallow: ${path}`) : ['Disallow:']),
    ...paths(allow, 'Exceptions').map((path) => `Allow: ${path}`),
    ...(crawlDelay === null ? [] : [`Crawl-delay: ${crawlDelay}`]),
  ]
  const groups = [everyone.join('\n')]
  if (blockAi && access === 'all') {
    groups.push([...AI_CRAWLERS.map((name) => `User-agent: ${name}`), 'Disallow: /'].join('\n'))
  }
  if (sitemap.trim()) groups.push(`Sitemap: ${readWebUrl(sitemap, 'The sitemap address').href}`)
  return `${groups.join('\n\n')}\n`
}

export const examples = [
  {
    values: {
      disallow: '/admin/\n/cart',
      allow: '/admin/help/',
      sitemap: 'https://example.com/sitemap.xml',
    },
    output:
      'User-agent: *\nDisallow: /admin/\nDisallow: /cart\nAllow: /admin/help/\n\nSitemap: https://example.com/sitemap.xml\n',
  },
  { values: {}, output: 'User-agent: *\nDisallow:\n' },
  {
    values: { access: 'none', allow: '/public/', crawlDelay: 10 },
    output: 'User-agent: *\nDisallow: /\nAllow: /public/\nCrawl-delay: 10\n',
  },
  {
    values: { blockAi: true },
    output: `User-agent: *\nDisallow:\n\n${AI_CRAWLERS.map((name) => `User-agent: ${name}\n`).join('')}Disallow: /\n`,
  },
]

export const invalid = [
  { values: { disallow: 'admin' } },
  { values: { allow: '/a b' } },
  { values: { sitemap: 'sitemap.xml' } },
]
