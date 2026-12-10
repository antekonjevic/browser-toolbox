// Site-wide settings. SITE_URL is the only place the domain is written.

// Switched on at launch. While false, every page carries
// noindex and no sitemap is written, so early deploys stay out of search results.
export const LAUNCHED = true

export const SITE_NAME = 'Toolbox'
export const REPO_URL = 'https://github.com/antekonjevic/browser-toolbox'
export const QR_APP_URL = 'https://antekonjevic.github.io/browser-qr-code-generator/'
export const SITE_URL = 'https://toolbox.konjevicante.com'
export const SITE_DESCRIPTION =
  'Hundreds of small single-purpose tools that run entirely in your browser. Nothing you type leaves your device.'

// What the offline switch says it stores, in MB. The build fails when the
// real size rounds to another number.
export const OFFLINE_MB = 4

/** Builds a page title such as "Base64 encode | Toolbox". */
export function pageTitle(title) {
  return title ? `${title} | ${SITE_NAME}` : SITE_NAME
}
