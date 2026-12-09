// Web addresses as people type them into a form.
import { ToolError } from '#toolkit/tool-error.js'

/**
 * Reads a full http or https address. `name` says which field it is, for the
 * error message. With `addScheme`, "example.com/page" is read as https.
 */
export function readWebUrl(text, name = 'The address', { addScheme = false } = {}) {
  const problem = new ToolError(
    `${name} is not a full web address. It looks like https://example.com/page.`,
  )
  const trimmed = text.trim()
  const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)
  // Only a host name can go without a scheme: "/page" and "page" are paths.
  if (!hasScheme && (!addScheme || !/^[a-z0-9]/i.test(trimmed))) throw problem
  let url
  try {
    url = new URL(hasScheme ? trimmed : `https://${trimmed}`)
  } catch {
    throw problem
  }
  if (!['http:', 'https:'].includes(url.protocol) || !url.hostname.includes('.')) throw problem
  return url
}
