// The response headers that switch on a browser's protections for a site.
import { HEADER_FORMAT_FIELD, formatHeaders } from '#lib/net/header-formats.js'
import { ToolError } from '#toolkit/tool-error.js'

export const outputs = [{ id: 'notes', label: 'Worth knowing', wide: true }]
export const outputLabel = 'Headers'

const YEAR = 31_536_000
const LEFT_OUT = { value: '', label: 'Leave out' }

const FEATURES = [
  'camera',
  'microphone',
  'geolocation',
  'payment',
  'usb',
  'bluetooth',
  'midi',
  'accelerometer',
  'gyroscope',
  'magnetometer',
  'display-capture',
  'screen-wake-lock',
  'autoplay',
  'fullscreen',
]

const hsts = ({ hsts }) => hsts

export const fields = [
  {
    id: 'hsts',
    type: 'switch',
    label: 'Always use HTTPS (Strict-Transport-Security)',
    default: true,
  },
  {
    id: 'hstsAge',
    type: 'select',
    label: 'Browsers remember it for',
    data: [
      { value: '300', label: '5 minutes (to try it out)' },
      { value: '86400', label: '1 day' },
      { value: '2592000', label: '30 days' },
      { value: '15552000', label: '6 months' },
      { value: String(YEAR), label: '1 year' },
      { value: String(2 * YEAR), label: '2 years' },
    ],
    default: String(YEAR),
    show: hsts,
  },
  {
    id: 'hstsSubdomains',
    type: 'switch',
    label: 'Subdomains too (includeSubDomains)',
    default: true,
    show: hsts,
  },
  {
    id: 'hstsPreload',
    type: 'switch',
    label: 'Ready for the browsers’ preload list (preload)',
    default: false,
    show: hsts,
  },
  {
    id: 'nosniff',
    type: 'switch',
    label: 'Trust the declared file type (X-Content-Type-Options: nosniff)',
    default: true,
    wide: true,
  },
  {
    id: 'frame',
    type: 'select',
    label: 'Other sites showing your pages in a frame (X-Frame-Options)',
    data: [
      { value: 'DENY', label: 'Nobody may (DENY)' },
      { value: 'SAMEORIGIN', label: 'Only your own site (SAMEORIGIN)' },
      LEFT_OUT,
    ],
    default: 'SAMEORIGIN',
  },
  {
    id: 'referrer',
    type: 'select',
    label: 'What links tell other sites (Referrer-Policy)',
    data: [
      { value: 'no-referrer', label: 'Nothing (no-referrer)' },
      { value: 'same-origin', label: 'Nothing; your own site gets the address (same-origin)' },
      { value: 'strict-origin', label: 'Your domain only (strict-origin)' },
      {
        value: 'strict-origin-when-cross-origin',
        label: 'Your domain only; your own site gets the address (strict-origin-when-cross-origin)',
      },
      { value: 'origin', label: 'Your domain only, even to http sites (origin)' },
      { value: 'origin-when-cross-origin', label: 'origin-when-cross-origin' },
      { value: 'no-referrer-when-downgrade', label: 'no-referrer-when-downgrade' },
      { value: 'unsafe-url', label: 'The full address, always (unsafe-url)' },
      LEFT_OUT,
    ],
    default: 'strict-origin-when-cross-origin',
  },
  {
    id: 'features',
    type: 'chips',
    label: 'Browser features to turn off (Permissions-Policy)',
    data: FEATURES.map((value) => ({ value, label: value })),
    default: ['camera', 'microphone', 'geolocation'],
  },
  {
    id: 'coop',
    type: 'select',
    label: 'Windows you open or that open you (Cross-Origin-Opener-Policy)',
    data: [
      LEFT_OUT,
      { value: 'same-origin', label: 'Cut off from other sites (same-origin)' },
      {
        value: 'same-origin-allow-popups',
        label: 'Popups you open keep their link (same-origin-allow-popups)',
      },
    ],
    default: '',
  },
  {
    id: 'corp',
    type: 'select',
    label: 'Who may load your files (Cross-Origin-Resource-Policy)',
    data: [
      LEFT_OUT,
      { value: 'same-origin', label: 'Only this origin (same-origin)' },
      { value: 'same-site', label: 'This site and its subdomains (same-site)' },
      { value: 'cross-origin', label: 'Any site (cross-origin)' },
    ],
    default: '',
  },
  {
    id: 'coep',
    type: 'select',
    label: 'Files your pages load from elsewhere (Cross-Origin-Embedder-Policy)',
    data: [
      LEFT_OUT,
      { value: 'require-corp', label: 'Only files that allow it (require-corp)' },
      { value: 'credentialless', label: 'Loaded without cookies (credentialless)' },
    ],
    default: '',
  },
  { ...HEADER_FORMAT_FIELD, wide: true },
]

function transportSecurity({ hstsAge, hstsSubdomains, hstsPreload }) {
  // The preload list (hstspreload.org) takes only sites that cover their subdomains for a year.
  if (hstsPreload && (!hstsSubdomains || Number(hstsAge) < YEAR)) {
    throw new ToolError(
      'The preload list takes only sites that include their subdomains and are remembered for at least 1 year.',
    )
  }
  return [`max-age=${hstsAge}`, hstsSubdomains && 'includeSubDomains', hstsPreload && 'preload']
    .filter(Boolean)
    .join('; ')
}

const TRY_OUT = '300'
const EASY = 'Each of these headers is easy to take back: a change counts from the next response.'
const HSTS_NOTE =
  'A browser that has seen Strict-Transport-Security refuses plain http for the site until the time is up, and the header cannot be taken back sooner. Try it with 5 minutes first.'
const SUBDOMAINS_NOTE =
  'With includeSubDomains that holds for every subdomain: one that still runs on http is locked out for as long.'
const PRELOAD_NOTE =
  'The preload list is built into the browsers: leaving it takes months, until new versions have reached everyone.'
const COOP_NOTE =
  'Cross-Origin-Opener-Policy: same-origin cuts the link to windows of other sites, which breaks sign-in and payment popups that report back to the page that opened them.'
const CORP_NOTE =
  'Cross-Origin-Resource-Policy: same-origin keeps every other site, your own subdomains included, from loading your pictures, scripts and fonts.'
const COEP_NOTES = {
  'require-corp':
    'Cross-Origin-Embedder-Policy: require-corp blocks every file from another site (pictures, scripts, fonts, frames) that does not allow it with Cross-Origin-Resource-Policy or CORS headers.',
  credentialless:
    'Cross-Origin-Embedder-Policy: credentialless loads files from other sites without cookies, so a file that needs a login fails.',
}

/** What is hard to take back or breaks something, as sentences. */
function review({ hsts, hstsAge, hstsSubdomains, hstsPreload, coop, corp, coep }) {
  const notes = []
  if (hsts && hstsAge !== TRY_OUT) {
    notes.push(HSTS_NOTE)
    if (hstsSubdomains) notes.push(SUBDOMAINS_NOTE)
  }
  if (hsts && hstsPreload) notes.push(PRELOAD_NOTE)
  if (coop === 'same-origin') notes.push(COOP_NOTE)
  if (corp === 'same-origin') notes.push(CORP_NOTE)
  if (coep) notes.push(COEP_NOTES[coep])
  return notes.join(' ') || EASY
}

export function build(values) {
  const { nosniff, frame, referrer, features, coop, corp, coep, format } = values
  const headers = [
    values.hsts && ['Strict-Transport-Security', transportSecurity(values)],
    nosniff && ['X-Content-Type-Options', 'nosniff'],
    frame && ['X-Frame-Options', frame],
    referrer && ['Referrer-Policy', referrer],
    features.length > 0 && [
      'Permissions-Policy',
      // In the order of the list, whatever order they were chosen in.
      FEATURES.filter((feature) => features.includes(feature))
        .map((feature) => `${feature}=()`)
        .join(', '),
    ],
    coop && ['Cross-Origin-Opener-Policy', coop],
    corp && ['Cross-Origin-Resource-Policy', corp],
    coep && ['Cross-Origin-Embedder-Policy', coep],
  ]
  return { text: formatHeaders(headers.filter(Boolean), format), notes: review(values) }
}

const NOTHING = {
  hsts: false,
  nosniff: false,
  frame: '',
  referrer: '',
  features: [],
}

export const examples = [
  {
    values: {},
    output: {
      text: [
        'Strict-Transport-Security: max-age=31536000; includeSubDomains',
        'X-Content-Type-Options: nosniff',
        'X-Frame-Options: SAMEORIGIN',
        'Referrer-Policy: strict-origin-when-cross-origin',
        'Permissions-Policy: camera=(), microphone=(), geolocation=()',
      ].join('\n'),
      notes: `${HSTS_NOTE} ${SUBDOMAINS_NOTE}`,
    },
  },
  {
    values: {
      hstsAge: '63072000',
      hstsPreload: true,
      frame: 'DENY',
      referrer: 'no-referrer',
      features: ['payment', 'camera'],
      coop: 'same-origin',
      corp: 'same-site',
      coep: 'require-corp',
      format: 'nginx',
    },
    output: {
      text: [
        'add_header Strict-Transport-Security "max-age=63072000; includeSubDomains; preload" always;',
        'add_header X-Content-Type-Options "nosniff" always;',
        'add_header X-Frame-Options "DENY" always;',
        'add_header Referrer-Policy "no-referrer" always;',
        'add_header Permissions-Policy "camera=(), payment=()" always;',
        'add_header Cross-Origin-Opener-Policy "same-origin" always;',
        'add_header Cross-Origin-Resource-Policy "same-site" always;',
        'add_header Cross-Origin-Embedder-Policy "require-corp" always;',
      ].join('\n'),
      notes: `${HSTS_NOTE} ${SUBDOMAINS_NOTE} ${PRELOAD_NOTE} ${COOP_NOTE} ${COEP_NOTES['require-corp']}`,
    },
  },
  {
    values: { ...NOTHING, hsts: true, hstsAge: '300', hstsSubdomains: false, format: 'apache' },
    output: {
      text: [
        '<IfModule mod_headers.c>',
        '  Header always set Strict-Transport-Security "max-age=300"',
        '</IfModule>',
      ].join('\n'),
      notes: EASY,
    },
  },
  {
    values: { ...NOTHING, hsts: true, hstsAge: '86400', hstsSubdomains: false },
    output: { text: 'Strict-Transport-Security: max-age=86400', notes: HSTS_NOTE },
  },
  {
    values: { ...NOTHING, nosniff: true, format: 'netlify' },
    output: { text: '/*\n  X-Content-Type-Options: nosniff', notes: EASY },
  },
  {
    values: {
      ...NOTHING,
      coop: 'same-origin-allow-popups',
      corp: 'same-origin',
      coep: 'credentialless',
    },
    output: {
      text: [
        'Cross-Origin-Opener-Policy: same-origin-allow-popups',
        'Cross-Origin-Resource-Policy: same-origin',
        'Cross-Origin-Embedder-Policy: credentialless',
      ].join('\n'),
      notes: `${CORP_NOTE} ${COEP_NOTES.credentialless}`,
    },
  },
]

export const invalid = [
  { values: NOTHING },
  { values: { hstsPreload: true, hstsSubdomains: false } },
  { values: { hstsPreload: true, hstsAge: '15552000' } },
]
