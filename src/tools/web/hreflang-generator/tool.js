// hreflang: the versions of one page in other languages, for search engines.
import { escapeHtml } from '#lib/markup/escape.js'
import { readWebUrl } from '#lib/net/urls.js'
import { readLanguageTag } from '#lib/text/language-tags.js'
import { listItems } from '#lib/text/lists.js'
import { ToolError } from '#toolkit/tool-error.js'

export const outputLabel = 'Tags'

export const fields = [
  {
    id: 'pages',
    type: 'textarea',
    label: 'Versions of the page (one per line: the language, a space, the address)',
    default: '',
    placeholder:
      'en https://example.com/\nen-GB https://example.com/uk/\nde https://example.com/de/',
    required: true,
    rows: 4,
  },
  {
    id: 'fallback',
    type: 'text',
    label: 'Page for every other language (x-default)',
    default: '',
    placeholder: 'https://example.com/',
    wide: true,
  },
  {
    id: 'format',
    type: 'select',
    label: 'Write as',
    data: [
      { value: 'html', label: 'HTML tags, for the <head>' },
      { value: 'header', label: 'HTTP Link header, for PDFs and other files' },
      { value: 'sitemap', label: 'XML sitemap' },
    ],
    default: 'html',
    wide: true,
  },
]

const FALLBACK = 'x-default'

/** The lines as a list of [language, address], with the fallback last. */
function readVersions(pages, fallback) {
  const versions = []
  const add = (code, address) => {
    const language = code.toLowerCase() === FALLBACK ? FALLBACK : readLanguageTag(code)
    if (versions.some(([taken]) => taken === language)) {
      throw new ToolError(
        `${language} is there twice. A language, or a language and country, can point to one address only.`,
      )
    }
    versions.push([language, readWebUrl(address, `The address for ${language}`).href])
  }
  for (const line of listItems(pages)) {
    const parts = line.split(/[\s,]+/).filter(Boolean)
    if (parts.length !== 2) {
      throw new ToolError(
        `“${line}” needs two parts with a space between them: the language and the address, such as en-GB https://example.com/uk/.`,
      )
    }
    // Either order is fine.
    const [code, address] = /^https?:/i.test(parts[0]) ? [parts[1], parts[0]] : parts
    add(code, address)
  }
  if (fallback.trim()) add(FALLBACK, fallback.trim())
  // The fallback goes last, wherever it was written.
  return [
    ...versions.filter(([language]) => language !== FALLBACK),
    ...versions.filter(([language]) => language === FALLBACK),
  ]
}

const link = ([language, address], tag = 'link', end = '>') =>
  `<${tag} rel="alternate" hreflang="${language}" href="${escapeHtml(address)}"${end}`

const WRITERS = {
  html: (versions) => versions.map((version) => link(version)).join('\n'),
  header: (versions) =>
    `Link: ${versions
      .map(([language, address]) => `<${address}>; rel="alternate"; hreflang="${language}"`)
      .join(', ')}`,
  sitemap(versions) {
    const links = versions.map((version) => `    ${link(version, 'xhtml:link', ' />')}`)
    // Every address gets an entry, and every entry the whole set.
    const addresses = [...new Set(versions.map(([, address]) => address))]
    return [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
      ...addresses.flatMap((address) => [
        '  <url>',
        `    <loc>${escapeHtml(address)}</loc>`,
        ...links,
        '  </url>',
      ]),
      '</urlset>',
    ].join('\n')
  },
}

export function build({ pages, fallback, format }) {
  return WRITERS[format](readVersions(pages, fallback))
}

const THREE = 'en https://example.com/\nen-GB https://example.com/uk/\nde https://example.com/de/'

export const examples = [
  {
    values: { pages: THREE, fallback: 'https://example.com/' },
    output: [
      '<link rel="alternate" hreflang="en" href="https://example.com/">',
      '<link rel="alternate" hreflang="en-GB" href="https://example.com/uk/">',
      '<link rel="alternate" hreflang="de" href="https://example.com/de/">',
      '<link rel="alternate" hreflang="x-default" href="https://example.com/">',
    ].join('\n'),
  },
  {
    values: {
      pages:
        'X-Default https://example.com/choose\nhttps://example.com/hk/?a=1&b=2 ZH_hant_hk\n  PT-br,   https://Example.com/br  ',
    },
    output: [
      '<link rel="alternate" hreflang="zh-Hant-HK" href="https://example.com/hk/?a=1&amp;b=2">',
      '<link rel="alternate" hreflang="pt-BR" href="https://example.com/br">',
      '<link rel="alternate" hreflang="x-default" href="https://example.com/choose">',
    ].join('\n'),
  },
  {
    values: {
      pages: 'en https://example.com/a.pdf\nfr https://example.com/fr/a.pdf',
      format: 'header',
    },
    output:
      'Link: <https://example.com/a.pdf>; rel="alternate"; hreflang="en", <https://example.com/fr/a.pdf>; rel="alternate"; hreflang="fr"',
  },
  {
    values: {
      pages:
        'en-US https://example.com/\nen-CA https://example.com/\nfr-CA https://example.com/fr/?a=1&b=2',
      fallback: 'https://example.com/',
      format: 'sitemap',
    },
    output: [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
      '  <url>',
      '    <loc>https://example.com/</loc>',
      '    <xhtml:link rel="alternate" hreflang="en-US" href="https://example.com/" />',
      '    <xhtml:link rel="alternate" hreflang="en-CA" href="https://example.com/" />',
      '    <xhtml:link rel="alternate" hreflang="fr-CA" href="https://example.com/fr/?a=1&amp;b=2" />',
      '    <xhtml:link rel="alternate" hreflang="x-default" href="https://example.com/" />',
      '  </url>',
      '  <url>',
      '    <loc>https://example.com/fr/?a=1&amp;b=2</loc>',
      '    <xhtml:link rel="alternate" hreflang="en-US" href="https://example.com/" />',
      '    <xhtml:link rel="alternate" hreflang="en-CA" href="https://example.com/" />',
      '    <xhtml:link rel="alternate" hreflang="fr-CA" href="https://example.com/fr/?a=1&amp;b=2" />',
      '    <xhtml:link rel="alternate" hreflang="x-default" href="https://example.com/" />',
      '  </url>',
      '</urlset>',
    ].join('\n'),
  },
]

export const invalid = [
  { values: { pages: 'en' } },
  { values: { pages: 'en https://example.com/ extra' } },
  { values: { pages: 'en-UK https://example.com/uk/' } },
  { values: { pages: 'english https://example.com/' } },
  { values: { pages: 'en /uk/' } },
  { values: { pages: 'en example.com' } },
  { values: { pages: 'en https://example.com/\nEN https://example.com/en/' } },
  { values: { pages: 'x-default https://example.com/', fallback: 'https://example.com/' } },
  { values: { pages: 'en https://example.com/', fallback: 'home' } },
]
