// Response headers written the way each kind of server is configured.
import { ToolError } from '#toolkit/tool-error.js'

export const HEADER_FORMAT_FIELD = {
  id: 'format',
  type: 'select',
  label: 'Write for',
  data: [
    { value: 'plain', label: 'Plain headers' },
    { value: 'nginx', label: 'Nginx' },
    { value: 'apache', label: 'Apache (.htaccess)' },
    { value: 'caddy', label: 'Caddy' },
    { value: 'netlify', label: '_headers file (Netlify, Cloudflare Pages)' },
    { value: 'vercel', label: 'vercel.json' },
    { value: 'express', label: 'Node.js (Express)' },
  ],
  default: 'plain',
}

// Inside double quotes, a backslash goes before a quote or a backslash.
const quoted = (value) => `"${value.replace(/[\\"]/g, '\\$&')}"`
const jsString = (value) => `'${value.replace(/[\\']/g, '\\$&')}'`

const WRITERS = {
  plain: (headers) => headers.map(([name, value]) => `${name}: ${value}`).join('\n'),
  // "always" adds the header to error pages too.
  nginx: (headers) =>
    headers.map(([name, value]) => `add_header ${name} ${quoted(value)} always;`).join('\n'),
  apache: (headers) =>
    [
      '<IfModule mod_headers.c>',
      ...headers.map(([name, value]) => `  Header always set ${name} ${quoted(value)}`),
      '</IfModule>',
    ].join('\n'),
  caddy: (headers) =>
    ['header {', ...headers.map(([name, value]) => `\t${name} ${quoted(value)}`), '}'].join('\n'),
  netlify: (headers) => ['/*', ...headers.map(([name, value]) => `  ${name}: ${value}`)].join('\n'),
  vercel: (headers) =>
    JSON.stringify(
      {
        headers: [{ source: '/(.*)', headers: headers.map(([key, value]) => ({ key, value })) }],
      },
      null,
      2,
    ),
  express: (headers) =>
    [
      'app.use((req, res, next) => {',
      ...headers.map(([name, value]) => `  res.setHeader(${jsString(name)}, ${jsString(value)})`),
      '  next()',
      '})',
    ].join('\n'),
}

/**
 * The headers, a list of [name, value], as the configuration of a server
 * (`format` is a value of HEADER_FORMAT_FIELD) that sends them with every
 * response.
 */
export function formatHeaders(headers, format = 'plain') {
  if (headers.length === 0) throw new ToolError('Choose at least one header.')
  for (const [name, value] of headers) {
    if (/[\r\n]/.test(value)) {
      throw new ToolError(`The value of ${name} has a line break, which a header cannot hold.`)
    }
    // Nginx reads $name inside a value as one of its variables, and has no way to write a plain $.
    if (format === 'nginx' && value.includes('$')) {
      throw new ToolError(
        `The value of ${name} has a $ sign, which Nginx reads as the start of a variable. Leave it out, or set this header another way.`,
      )
    }
  }
  return WRITERS[format](headers)
}

/** The words of a field of free text: separated by spaces, commas or line breaks. */
export const words = (text) => text.split(/[\s,]+/).filter(Boolean)

/** An origin as browsers write it (scheme, host and port), or null when the text is not one. */
export function readOrigin(text) {
  const trimmed = text.trim()
  if (!/^[a-z][a-z0-9+.-]*:\/\/[^/?#\s]+\/?$/i.test(trimmed)) return null
  try {
    const { origin } = new URL(trimmed)
    return origin === 'null' ? trimmed.replace(/\/$/, '').toLowerCase() : origin
  } catch {
    return null
  }
}
