// Pure builders for the files the post-build step writes.
import { createHash } from 'node:crypto'

/**
 * robots.txt. Crawling is always allowed, so crawlers can read the noindex
 * tags before launch; the sitemap is announced only after launch.
 */
export function robotsTxt({ launched, siteUrl }) {
  const lines = ['User-agent: *', 'Allow: /']
  if (launched) lines.push('', `Sitemap: ${siteUrl}/sitemap.xml`)
  return `${lines.join('\n')}\n`
}

const escapeXml = (text) =>
  text.replace(
    /[<>&'"]/g,
    (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c],
  )

/** sitemap.xml for the given page addresses. */
export function sitemapXml({ siteUrl, paths }) {
  const urls = paths.map((p) => `  <url><loc>${escapeXml(siteUrl + p)}</loc></url>`)
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n')
}

/**
 * The files the service worker stores on the first visit: all code and
 * styles, the shell page, the icon and the licence notices. Per-page HTML,
 * the 404 page and crawler files are left out. Paths are site-relative, sorted, with a leading slash.
 */
export function precacheFiles(files) {
  return files
    .filter(
      (file) =>
        file.startsWith('assets/') ||
        ['__spa-fallback.html', 'favicon.svg', 'licenses.txt'].includes(file),
    )
    .map((file) => `/${file}`)
    .sort()
}

/**
 * A version that changes whenever any stored file changes, so browsers see a
 * new service worker and offer the update. `contents` maps path → file content.
 */
export function cacheVersion(contents) {
  const hash = createHash('sha256')
  for (const [file, content] of [...contents].sort(([a], [b]) => a.localeCompare(b))) {
    hash.update(file).update('\0').update(content).update('\0')
  }
  return hash.digest('hex').slice(0, 16)
}

/**
 * Fills the service worker template with the version and the files to store,
 * each as [address, bytes].
 */
export function serviceWorkerSource(template, { version, files }) {
  const VERSION = "'dev' /* VERSION */"
  const FILES = '[] /* FILES */'
  if (!template.includes(VERSION) || !template.includes(FILES)) {
    throw new Error('Service worker template placeholders not found')
  }
  return template.replace(VERSION, JSON.stringify(version)).replace(FILES, JSON.stringify(files))
}
