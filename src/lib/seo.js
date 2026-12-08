// Builds the <head> tags for a page, as React Router `meta` entries.
import { LAUNCHED, SITE_NAME, SITE_URL, pageTitle } from '../config.js'

export const OG_IMAGE = { path: '/og-image.png', width: 1200, height: 630 }

/**
 * @param {object} page
 * @param {string} [page.title] Tool title; omitted for the home page.
 * @param {string} page.description
 * @param {string} [page.path] Canonical path with trailing slash; omitted for the 404 page.
 * @param {boolean} [page.noindex] Keep the page out of search results.
 * @param {object} [page.jsonLd] Structured data.
 * @param {boolean} [launched] While false, every page is noindex.
 */
export function pageMeta(
  { title, description, path, noindex = false, jsonLd },
  launched = LAUNCHED,
) {
  const fullTitle = pageTitle(title)
  const tags = [{ title: fullTitle }, { name: 'description', content: description }]
  if (noindex || !launched) tags.push({ name: 'robots', content: 'noindex' })
  if (path) {
    tags.push(
      { tagName: 'link', rel: 'canonical', href: SITE_URL + path },
      { property: 'og:url', content: SITE_URL + path },
    )
  }
  tags.push(
    { property: 'og:type', content: 'website' },
    { property: 'og:site_name', content: SITE_NAME },
    { property: 'og:title', content: fullTitle },
    { property: 'og:description', content: description },
    { property: 'og:image', content: SITE_URL + OG_IMAGE.path },
    { property: 'og:image:width', content: String(OG_IMAGE.width) },
    { property: 'og:image:height', content: String(OG_IMAGE.height) },
    { property: 'og:image:alt', content: `${SITE_NAME}: small tools that run in your browser` },
    { name: 'twitter:card', content: 'summary_large_image' },
  )
  if (jsonLd) tags.push({ 'script:ld+json': jsonLd })
  return tags
}

/** Structured data for a tool page. */
export function toolJsonLd(tool, path) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: tool.title,
    description: tool.description,
    url: SITE_URL + path,
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    browserRequirements: 'Requires JavaScript',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  }
}

/** Structured data for the home page. */
export function siteJsonLd(description) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: `${SITE_URL}/`,
    description,
  }
}
