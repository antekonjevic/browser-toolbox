// The response headers that switch on a browser's protections for a site.
import { HEADER_FORMAT_FIELD, formatHeaders } from '#lib/net/header-formats.js'
import { ToolError } from '#toolkit/tool-error.js'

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
  return formatHeaders(headers.filter(Boolean), format)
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
    output: [
      'Strict-Transport-Security: max-age=31536000; includeSubDomains',
      'X-Content-Type-Options: nosniff',
      'X-Frame-Options: SAMEORIGIN',
      'Referrer-Policy: strict-origin-when-cross-origin',
      'Permissions-Policy: camera=(), microphone=(), geolocation=()',
    ].join('\n'),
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
    output: [
      'add_header Strict-Transport-Security "max-age=63072000; includeSubDomains; preload" always;',
      'add_header X-Content-Type-Options "nosniff" always;',
      'add_header X-Frame-Options "DENY" always;',
      'add_header Referrer-Policy "no-referrer" always;',
      'add_header Permissions-Policy "camera=(), payment=()" always;',
      'add_header Cross-Origin-Opener-Policy "same-origin" always;',
      'add_header Cross-Origin-Resource-Policy "same-site" always;',
      'add_header Cross-Origin-Embedder-Policy "require-corp" always;',
    ].join('\n'),
  },
  {
    values: { ...NOTHING, hsts: true, hstsAge: '300', hstsSubdomains: false, format: 'apache' },
    output: [
      '<IfModule mod_headers.c>',
      '  Header always set Strict-Transport-Security "max-age=300"',
      '</IfModule>',
    ].join('\n'),
  },
  {
    values: { ...NOTHING, nosniff: true, format: 'netlify' },
    output: '/*\n  X-Content-Type-Options: nosniff',
  },
]

export const invalid = [
  { values: NOTHING },
  { values: { hstsPreload: true, hstsSubdomains: false } },
  { values: { hstsPreload: true, hstsAge: '15552000' } },
]
