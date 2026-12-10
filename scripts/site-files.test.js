import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import {
  cacheVersion,
  precacheFiles,
  robotsTxt,
  serviceWorkerSource,
  sitemapXml,
} from './site-files.js'

const siteUrl = 'https://toolbox.konjevicante.com'

describe('robotsTxt', () => {
  it('allows crawling but announces no sitemap before launch', () => {
    expect(robotsTxt({ launched: false, siteUrl })).toBe('User-agent: *\nAllow: /\n')
  })

  it('announces the sitemap after launch', () => {
    expect(robotsTxt({ launched: true, siteUrl })).toBe(
      'User-agent: *\nAllow: /\n\nSitemap: https://toolbox.konjevicante.com/sitemap.xml\n',
    )
  })
})

describe('sitemapXml', () => {
  it('lists every address as an absolute URL', () => {
    const xml = sitemapXml({ siteUrl, paths: ['/', '/base64-encode/'] })
    expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">')
    expect(xml).toContain('<url><loc>https://toolbox.konjevicante.com/</loc></url>')
    expect(xml).toContain('<url><loc>https://toolbox.konjevicante.com/base64-encode/</loc></url>')
  })

  it('escapes XML special characters', () => {
    expect(sitemapXml({ siteUrl, paths: ['/a&b<\'">/'] })).toContain(
      '<loc>https://toolbox.konjevicante.com/a&amp;b&lt;&apos;&quot;&gt;/</loc>',
    )
  })
})

describe('precacheFiles', () => {
  it('keeps code, styles, the shell page, the icon and the licence notices, and nothing else', () => {
    expect(
      precacheFiles([
        'index.html',
        'base64-encode/index.html',
        '404.html',
        'robots.txt',
        'og-image.png',
        'assets/root-1.css',
        '__spa-fallback.html',
        'assets/entry-2.js',
        'favicon.svg',
        'licenses.txt',
      ]),
    ).toEqual([
      '/__spa-fallback.html',
      '/assets/entry-2.js',
      '/assets/root-1.css',
      '/favicon.svg',
      '/licenses.txt',
    ])
  })
})

describe('cacheVersion', () => {
  const files = new Map([
    ['/a.js', 'one'],
    ['/b.js', 'two'],
  ])

  it('is stable regardless of file order', () => {
    expect(cacheVersion(files)).toBe(cacheVersion(new Map([...files].reverse())))
    expect(cacheVersion(files)).toMatch(/^[0-9a-f]{16}$/)
  })

  it('changes when any file changes', () => {
    expect(cacheVersion(new Map([...files, ['/b.js', 'three']]))).not.toBe(cacheVersion(files))
  })
})

describe('serviceWorkerSource', () => {
  it('fills the real template with the version and file list', async () => {
    const template = await readFile(new URL('./sw-template.js', import.meta.url), 'utf8')
    const source = serviceWorkerSource(template, { version: 'abc', files: [['/x.js', 120]] })
    expect(source).toContain('const VERSION = "abc"')
    expect(source).toContain('const FILES = [["/x.js",120]]')
  })

  it('fails loudly if the placeholders are missing', () => {
    expect(() => serviceWorkerSource('nothing here', { version: 'v', files: [] })).toThrow(
      'placeholders not found',
    )
  })
})
