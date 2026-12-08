import { createHash } from 'node:crypto'

// The Content Security Policy for every page.
// GitHub Pages cannot send headers, so it goes in a <meta> tag. Directives that
// only work as a header (frame-ancestors, report-uri, sandbox) are left out,
// because browsers log an error when they appear in a <meta> tag.
const DIRECTIVES = {
  'default-src': ["'none'"],
  'script-src': ["'self'"], // plus a hash for each inline script on the page
  'style-src': ["'self'", "'unsafe-inline'"], // Mantine writes inline styles
  'img-src': ["'self'", 'data:', 'blob:'],
  'font-src': ["'self'", 'data:'],
  'media-src': ["'self'", 'data:', 'blob:'],
  'connect-src': ["'self'"],
  'worker-src': ["'self'", 'blob:'],
  'frame-src': ["'self'", 'blob:'],
  'manifest-src': ["'self'"],
  'object-src': ["'none'"],
  'base-uri': ["'none'"],
  'form-action': ["'none'"],
}

const INLINE_SCRIPT = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g

/** Returns the CSP source ('sha256-…') for one inline script's text. */
export function scriptHash(text) {
  return `'sha256-${createHash('sha256').update(text, 'utf8').digest('base64')}'`
}

/** Builds the policy string, allowing exactly the inline scripts found in `html`. */
export function buildPolicy(html) {
  const hashes = [...html.matchAll(INLINE_SCRIPT)].map((match) => scriptHash(match[1]))
  const directives = {
    ...DIRECTIVES,
    'script-src': [...DIRECTIVES['script-src'], ...new Set(hashes)],
  }
  return Object.entries(directives)
    .map(([name, sources]) => `${name} ${sources.join(' ')}`)
    .join('; ')
}

/**
 * Inserts the CSP <meta> tag as the first element of <head>, so it applies to
 * everything after it. Throws if the page has no <head> or already has a policy.
 */
export function addPolicy(html) {
  if (html.includes('http-equiv="Content-Security-Policy"')) {
    throw new Error('Page already has a Content-Security-Policy')
  }
  const head = html.match(/<head[^>]*>/)
  if (!head) throw new Error('Page has no <head>')
  const tag = `<meta http-equiv="Content-Security-Policy" content="${buildPolicy(html)}"/>`
  const at = head.index + head[0].length
  return html.slice(0, at) + tag + html.slice(at)
}
