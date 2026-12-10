// Content Security Policy (CSP Level 3): which sources a page may load from.
import { HEADER_FORMAT_FIELD, formatHeaders, words } from '#lib/net/header-formats.js'
import { escapeHtml } from '#lib/markup/escape.js'
import { readWebUrl } from '#lib/net/urls.js'
import { ToolError } from '#toolkit/tool-error.js'

export const outputs = [{ id: 'notes', label: 'Worth knowing', wide: true }]
export const outputLabel = 'Policy'

// [directive, what it covers, starting value]
const DIRECTIVES = [
  ['default-src', 'everything not listed below', 'self'],
  ['script-src', 'scripts', ''],
  ['style-src', 'style sheets', ''],
  ['img-src', 'pictures', ''],
  ['font-src', 'fonts', ''],
  ['connect-src', 'fetch, XHR and WebSocket', ''],
  ['media-src', 'sound and video', ''],
  ['frame-src', 'pages shown in frames', ''],
  ['worker-src', 'workers', ''],
  ['manifest-src', 'the app manifest', ''],
  ['object-src', 'plugins', 'none'],
  ['base-uri', 'the <base> tag', 'self'],
  ['form-action', 'where forms may send', ''],
  ['frame-ancestors', 'who may frame this page', 'self'],
]
// A meta tag cannot carry these (the header can).
const HEADER_ONLY = ['frame-ancestors', 'sandbox']
// Written by a field of their own, so not taken from "Other directives".
const OWN_FIELD = {
  'upgrade-insecure-requests': 'the switch below',
  'report-uri': 'the field for reports',
  'report-to': 'the field for reports',
}

const META = 'meta'

export const fields = [
  ...DIRECTIVES.map(([id, covers, start]) => ({
    id,
    type: 'text',
    label: `${id} (${covers})`,
    default: start,
    placeholder: id === 'default-src' ? 'self https://cdn.example.com' : '',
  })),
  {
    id: 'other',
    type: 'text',
    label: 'Other directives (written as you give them, with ; between them)',
    default: '',
    placeholder: "sandbox allow-scripts; require-trusted-types-for 'script'",
    wide: true,
  },
  {
    id: 'upgrade',
    type: 'switch',
    label: 'Load http:// addresses over https:// (upgrade-insecure-requests)',
    default: false,
    wide: true,
  },
  {
    id: 'report',
    type: 'text',
    label: 'Send reports of what was blocked to',
    default: '',
    placeholder: 'https://example.com/csp-reports',
    wide: true,
  },
  {
    id: 'reportOnly',
    type: 'switch',
    label: 'Only report, block nothing (Content-Security-Policy-Report-Only)',
    default: false,
    wide: true,
  },
  {
    ...HEADER_FORMAT_FIELD,
    data: [...HEADER_FORMAT_FIELD.data, { value: META, label: 'HTML <meta> tag' }],
    wide: true,
  },
]

// People write these with or without their quotes; the policy needs the quotes.
const KEYWORDS = [
  'self',
  'none',
  'unsafe-inline',
  'unsafe-eval',
  'unsafe-hashes',
  'wasm-unsafe-eval',
  'strict-dynamic',
  'report-sample',
  'inline-speculation-rules',
]
// frame-ancestors takes addresses only.
const ANCESTOR_KEYWORDS = ['self', 'none']
const TOKEN = /^(nonce-[a-z0-9+/_-]+={0,2}|sha(256|384|512)-[a-z0-9+/_-]+={0,2})$/i
const SCHEME = /^[a-z][a-z0-9+.-]*:$/i
const HOST =
  /^([a-z][a-z0-9+.-]*:\/\/)?(\*|(\*\.)?[a-z0-9-]+(\.[a-z0-9-]+)*)(:(\d+|\*))?(\/[^\s;,'"]*)?$/i

/** One source as the policy writes it, or a ToolError saying why it is not one. */
function readSource(word, directive) {
  const bare = word.replace(/^'(.*)'$/, '$1')
  const lower = bare.toLowerCase()
  if (KEYWORDS.includes(lower)) {
    if (directive === 'frame-ancestors' && !ANCESTOR_KEYWORDS.includes(lower)) {
      throw new ToolError(
        `frame-ancestors takes 'self', 'none' and addresses only, so “${bare}” does not belong there.`,
      )
    }
    return `'${lower}'`
  }
  // The name of the hash is lower case; the value keeps its letters as they are.
  if (TOKEN.test(bare)) return `'${bare.replace(/^[a-z0-9]+-/i, (name) => name.toLowerCase())}'`
  if (bare === word && (SCHEME.test(word) || HOST.test(word))) return word
  throw new ToolError(
    `“${word}” in ${directive} is not a source. A source is a keyword such as self or none, a scheme such as https: or data:, or an address such as https://cdn.example.com or *.example.com.`,
  )
}

function readSources(text, directive) {
  const sources = [...new Set(words(text).map((word) => readSource(word, directive)))]
  if (sources.length > 1 && sources.includes("'none'")) {
    throw new ToolError(
      `In ${directive}, none stands alone: it means nothing may load, so it cannot sit next to other sources.`,
    )
  }
  return sources
}

const DIRECTIVE_NAME = /^[a-z][a-z0-9-]*$/
// A value is passed on as written: visible ASCII, with no , or ; (they end a policy or a directive).
const DIRECTIVE_VALUE = /^[!-+\--:<-~]+$/

/**
 * The directives of the free field as [name, values]. Only their shape is
 * checked: what the values mean is left to the browser.
 */
function readOthers(text, taken) {
  const others = []
  for (const part of text.split(/[;\n]/)) {
    const [first, ...values] = part.split(/\s+/).filter(Boolean)
    if (first === undefined) continue
    const name = first.toLowerCase()
    if (!DIRECTIVE_NAME.test(name)) {
      throw new ToolError(
        `“${first}” in the other directives is not the name of a directive. Write a name, then its values, with ; between directives: sandbox allow-scripts; script-src-elem 'self'.`,
      )
    }
    if (taken.includes(name) || name in OWN_FIELD) {
      throw new ToolError(
        `${name} has a place of its own: fill in ${OWN_FIELD[name] ?? 'its field above'} and leave it out of the other directives.`,
      )
    }
    if (others.some(([seen]) => seen === name)) {
      throw new ToolError(`${name} is in the other directives twice. Browsers read only the first.`)
    }
    for (const value of values) {
      if (!DIRECTIVE_VALUE.test(value)) {
        throw new ToolError(
          `“${value}” cannot be a value of ${name}: a policy has no place for it.`,
        )
      }
    }
    others.push([name, values])
  }
  return others
}

const WIDE_OPEN = ['*', 'http:', 'https:', 'data:']

/** What a reviewer would say about the policy, as sentences. */
function review(policy) {
  const notes = []
  const scripts = policy.get('script-src') ?? policy.get('default-src')
  if (!policy.has('default-src')) {
    notes.push(
      'Without default-src, every kind of content that has no directive of its own may load from anywhere.',
    )
  }
  if (scripts) {
    const from = policy.has('script-src') ? 'script-src' : 'default-src'
    const guarded = scripts.some(
      (source) => /^'(nonce|sha\d+)-/.test(source) || source === "'strict-dynamic'",
    )
    if (scripts.includes("'unsafe-inline'") && !guarded) {
      notes.push(
        `'unsafe-inline' in ${from} lets injected scripts run, which is the attack this header exists to stop. Use a nonce or a hash for your own inline scripts instead.`,
      )
    }
    if (scripts.includes("'unsafe-eval'")) {
      notes.push(`'unsafe-eval' in ${from} lets text be run as code with eval().`)
    }
    const open = scripts.filter((source) => WIDE_OPEN.includes(source))
    if (open.length > 0 && !scripts.includes("'strict-dynamic'")) {
      notes.push(
        `${open.join(' and ')} in ${from} lets scripts load from almost anywhere, so an attacker can host one too.`,
      )
    }
    if (scripts.some((source) => source.startsWith("'nonce-"))) {
      notes.push(
        'A nonce must be a new random value for every response: have the server fill it in, and never ship a fixed one.',
      )
    }
  }
  if (!policy.has('object-src') && !policy.has('default-src')) {
    notes.push("Add object-src 'none' to keep plugins out.")
  }
  if (!policy.has('base-uri')) {
    notes.push(
      'base-uri does not fall back to default-src: without it, an injected <base> tag can point your relative script addresses at another site.',
    )
  }
  return notes
}

export function build(values) {
  const { format, reportOnly } = values
  // Browsers ignore this directive in a policy that only reports.
  const upgrade = values.upgrade && !reportOnly
  const policy = new Map()
  for (const [directive] of DIRECTIVES) {
    const sources = readSources(values[directive], directive)
    if (sources.length > 0) policy.set(directive, sources)
  }
  const others = readOthers(
    values.other,
    DIRECTIVES.map(([directive]) => directive),
  )
  for (const [directive, sources] of others) policy.set(directive, sources)
  const report = values.report.trim() && readWebUrl(values.report, 'The address for reports').href
  if (policy.size === 0 && !upgrade) throw new ToolError('Fill in at least one directive.')
  if (reportOnly && !report) {
    throw new ToolError(
      'A policy that only reports needs an address to send the reports to, or nothing happens at all.',
    )
  }
  const notes = review(policy)
  const said = () => notes.join(' ') || 'Nothing stands out: no common weakness in this policy.'
  const directives = (entries) => [
    ...entries.map(([directive, sources]) => [directive, ...sources].join(' ')),
    ...(upgrade ? ['upgrade-insecure-requests'] : []),
  ]

  if (format === META) {
    if (reportOnly) {
      throw new ToolError(
        'A meta tag cannot carry a policy that only reports. Send Content-Security-Policy-Report-Only as a header.',
      )
    }
    const left = [...HEADER_ONLY.filter((directive) => policy.has(directive))]
    if (report) left.push('reporting')
    if (left.length > 0) {
      notes.unshift(
        `${left.join(' and ')} ${left.length > 1 ? 'do' : 'does'} not work in a meta tag and ${left.length > 1 ? 'are' : 'is'} left out: send the policy as a header to have ${left.length > 1 ? 'them' : 'it'}.`,
      )
    }
    const kept = directives([...policy].filter(([directive]) => !HEADER_ONLY.includes(directive)))
    if (kept.length === 0) {
      throw new ToolError('Nothing of this policy works in a meta tag. Send it as a header.')
    }
    return {
      text: `<meta http-equiv="Content-Security-Policy" content="${escapeHtml(kept.join('; '))}">`,
      notes: said(),
    }
  }

  const headers = []
  const parts = directives([...policy])
  if (report) {
    // report-to is the current way and needs the endpoint named in a header of
    // its own; report-uri is what older browsers read.
    headers.push(['Reporting-Endpoints', `csp-endpoint="${report}"`])
    parts.push(`report-uri ${report}`, 'report-to csp-endpoint')
  }
  headers.push([
    reportOnly ? 'Content-Security-Policy-Report-Only' : 'Content-Security-Policy',
    parts.join('; '),
  ])
  if (reportOnly) {
    notes.unshift(
      `This header blocks nothing: it only reports what the policy would block, which is the safe way to try a policy out.${values.upgrade ? ' upgrade-insecure-requests does nothing in such a policy, so it is left out.' : ''}`,
    )
  }
  return {
    text: formatHeaders(headers, format),
    notes: said(),
  }
}

const EMPTY = Object.fromEntries(DIRECTIVES.map(([id]) => [id, '']))
const NONCE_NOTE =
  'A nonce must be a new random value for every response: have the server fill it in, and never ship a fixed one.'
const BASE_NOTE =
  'base-uri does not fall back to default-src: without it, an injected <base> tag can point your relative script addresses at another site.'

export const examples = [
  {
    values: {
      'script-src': 'self https://cdn.example.com',
      'img-src': 'self data:',
      'style-src': "'self' unsafe-inline",
    },
    output: {
      text: "Content-Security-Policy: default-src 'self'; script-src 'self' https://cdn.example.com; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'self'; frame-ancestors 'self'",
      notes: 'Nothing stands out: no common weakness in this policy.',
    },
  },
  {
    values: {},
    output: {
      text: "Content-Security-Policy: default-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'self'",
      notes: 'Nothing stands out: no common weakness in this policy.',
    },
  },
  {
    values: {
      ...EMPTY,
      'script-src': 'Self UNSAFE-INLINE unsafe-eval https: self',
      format: 'nginx',
    },
    output: {
      text: `add_header Content-Security-Policy "script-src 'self' 'unsafe-inline' 'unsafe-eval' https:" always;`,
      notes: `Without default-src, every kind of content that has no directive of its own may load from anywhere. 'unsafe-inline' in script-src lets injected scripts run, which is the attack this header exists to stop. Use a nonce or a hash for your own inline scripts instead. 'unsafe-eval' in script-src lets text be run as code with eval(). https: in script-src lets scripts load from almost anywhere, so an attacker can host one too. Add object-src 'none' to keep plugins out. ${BASE_NOTE}`,
    },
  },
  {
    values: {
      ...EMPTY,
      'default-src': 'none',
      'script-src':
        "nonce-R4nd0m 'SHA256-B2yPHKaXnvFWtRChIbabYmUBFZdVfKKXHbWtWidDVF8=' strict-dynamic https: unsafe-inline",
      'base-uri': 'none',
    },
    output: {
      text: "Content-Security-Policy: default-src 'none'; script-src 'nonce-R4nd0m' 'sha256-B2yPHKaXnvFWtRChIbabYmUBFZdVfKKXHbWtWidDVF8=' 'strict-dynamic' https: 'unsafe-inline'; base-uri 'none'",
      notes: NONCE_NOTE,
    },
  },
  {
    values: { ...EMPTY, 'default-src': '* data:, unsafe-inline' },
    output: {
      text: "Content-Security-Policy: default-src * data: 'unsafe-inline'",
      notes: `'unsafe-inline' in default-src lets injected scripts run, which is the attack this header exists to stop. Use a nonce or a hash for your own inline scripts instead. * and data: in default-src lets scripts load from almost anywhere, so an attacker can host one too. ${BASE_NOTE}`,
    },
  },
  {
    values: {
      'connect-src': 'self wss://*.example.com:* https://api.example.com/v1/',
      upgrade: true,
      report: 'https://example.com/csp',
      reportOnly: true,
    },
    output: {
      text: [
        'Reporting-Endpoints: csp-endpoint="https://example.com/csp"',
        "Content-Security-Policy-Report-Only: default-src 'self'; connect-src 'self' wss://*.example.com:* https://api.example.com/v1/; object-src 'none'; base-uri 'self'; frame-ancestors 'self'; report-uri https://example.com/csp; report-to csp-endpoint",
      ].join('\n'),
      notes:
        'This header blocks nothing: it only reports what the policy would block, which is the safe way to try a policy out. upgrade-insecure-requests does nothing in such a policy, so it is left out.',
    },
  },
  {
    values: { ...EMPTY, 'default-src': 'self', upgrade: true, report: 'https://example.com/csp' },
    output: {
      text: [
        'Reporting-Endpoints: csp-endpoint="https://example.com/csp"',
        "Content-Security-Policy: default-src 'self'; upgrade-insecure-requests; report-uri https://example.com/csp; report-to csp-endpoint",
      ].join('\n'),
      notes: BASE_NOTE,
    },
  },
  {
    values: {
      ...EMPTY,
      'default-src': 'self',
      'base-uri': 'self',
      report: 'https://example.com/csp',
      reportOnly: true,
    },
    output: {
      text: [
        'Reporting-Endpoints: csp-endpoint="https://example.com/csp"',
        "Content-Security-Policy-Report-Only: default-src 'self'; base-uri 'self'; report-uri https://example.com/csp; report-to csp-endpoint",
      ].join('\n'),
      notes:
        'This header blocks nothing: it only reports what the policy would block, which is the safe way to try a policy out.',
    },
  },
  {
    values: { 'img-src': 'self https://img.example.com/a?b=1&c=2', format: 'meta' },
    output: {
      text: `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; img-src 'self' https://img.example.com/a?b=1&amp;c=2; object-src 'none'; base-uri 'self'">`,
      notes:
        'frame-ancestors does not work in a meta tag and is left out: send the policy as a header to have it.',
    },
  },
  {
    values: { report: 'https://example.com/csp', format: 'meta' },
    includes: {
      notes:
        'frame-ancestors and reporting do not work in a meta tag and are left out: send the policy as a header to have them.',
    },
  },
  {
    values: { ...EMPTY, 'default-src': 'self', 'base-uri': 'self', format: 'meta' },
    output: {
      text: `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; base-uri 'self'">`,
      notes: 'Nothing stands out: no common weakness in this policy.',
    },
  },
  {
    values: {
      other:
        " Sandbox allow-scripts allow-forms ;; script-src-elem 'self' https://cdn.example.com\nrequire-trusted-types-for 'script'; block-all-mixed-content",
    },
    output: {
      text: "Content-Security-Policy: default-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'self'; sandbox allow-scripts allow-forms; script-src-elem 'self' https://cdn.example.com; require-trusted-types-for 'script'; block-all-mixed-content",
      notes: 'Nothing stands out: no common weakness in this policy.',
    },
  },
  {
    values: { ...EMPTY, other: 'sandbox' },
    output: {
      text: 'Content-Security-Policy: sandbox',
      notes: `Without default-src, every kind of content that has no directive of its own may load from anywhere. Add object-src 'none' to keep plugins out. ${BASE_NOTE}`,
    },
  },
  {
    values: {
      ...EMPTY,
      'default-src': 'self',
      'base-uri': 'self',
      other: "sandbox allow-scripts; trusted-types default 'allow-duplicates'",
      format: 'meta',
    },
    output: {
      text: `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; base-uri 'self'; trusted-types default 'allow-duplicates'">`,
      notes:
        'sandbox does not work in a meta tag and is left out: send the policy as a header to have it.',
    },
  },
  {
    values: { ...EMPTY, upgrade: true, format: 'meta' },
    output: {
      text: '<meta http-equiv="Content-Security-Policy" content="upgrade-insecure-requests">',
      notes: `Without default-src, every kind of content that has no directive of its own may load from anywhere. Add object-src 'none' to keep plugins out. ${BASE_NOTE}`,
    },
  },
]

export const invalid = [
  { values: EMPTY },
  { values: { 'script-src': 'self none' } },
  { values: { 'script-src': "'self';" } },
  { values: { 'script-src': 'https://cdn.example.com;script-src-elem' } },
  { values: { 'img-src': "'https://img.example.com'" } },
  { values: { 'img-src': 'https://' } },
  { values: { 'img-src': 'exa_mple.com' } },
  { values: { 'frame-ancestors': 'self unsafe-inline' } },
  { values: { reportOnly: true } },
  { values: { report: 'csp-reports' } },
  { values: { report: 'https://example.com/csp', reportOnly: true, format: 'meta' } },
  { values: { ...EMPTY, 'frame-ancestors': 'none', format: 'meta' } },
  { values: { other: "'self' https:" } },
  { values: { other: 'script-src https://cdn.example.com' } },
  { values: { other: 'upgrade-insecure-requests' } },
  { values: { other: 'report-uri https://example.com/csp' } },
  { values: { other: 'sandbox; sandbox allow-scripts' } },
  { values: { other: 'sandbox allow-scripts, allow-forms' } },
  { values: { other: 'trusted-types caf\u{e9}' } },
  { values: { ...EMPTY, other: 'sandbox allow-scripts', format: 'meta' } },
]
