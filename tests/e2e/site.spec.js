// Checks every page of the built site: loads cleanly, passes the
// accessibility check in both themes, and carries the right tags.
import { LAUNCHED, SITE_URL } from '#site/config.js'
import { sitePaths } from '../../scripts/tool-folders.js'
import { axeViolations, expect, expectNoProblems, test } from './fixtures.js'

const PAGES = sitePaths()
// Pages with thousands of controls: their accessibility check takes many times
// as long as the others', and longer still on a busy machine.
const HEAVY = ['/emoji-picker/']

for (const path of PAGES) {
  for (const colorScheme of ['light', 'dark']) {
    test.describe(`${path} (${colorScheme})`, () => {
      test.use({ colorScheme })

      test('loads cleanly and passes the accessibility check', async ({ page, problems }) => {
        test.slow(HEAVY.includes(path))
        const response = await page.goto(path)
        expect(response.status()).toBe(200)
        await expect(page.locator('html')).toHaveAttribute('data-mantine-color-scheme', colorScheme)
        await expect(page.locator('h1')).toHaveCount(1)
        // React Router's inline scripts ran, so the policy allows them.
        expect(await page.evaluate(() => typeof window.__reactRouterRouteModules)).toBe('object')

        expect(await axeViolations(page)).toEqual([])

        expectNoProblems(problems)
      })
    })
  }
}

/** Reads the tags search engines see, straight from the prerendered HTML. */
async function headTags(request, path) {
  const html = await (await request.get(path)).text()
  const pick = (re) => html.match(re)?.[1] ?? null
  return {
    html,
    title: pick(/<title>([^<]*)<\/title>/),
    description: pick(/<meta name="description" content="([^"]*)"/),
    canonical: pick(/<link rel="canonical" href="([^"]*)"/),
    robots: pick(/<meta name="robots" content="([^"]*)"/),
    h1: pick(/<h1[^>]*>([^<]*)<\/h1>/),
  }
}

test.describe('search engine tags', () => {
  test('every page has its own title, description, canonical URL and h1', async ({ request }) => {
    const pages = await Promise.all(PAGES.map((path) => headTags(request, path)))
    for (const [i, tags] of pages.entries()) {
      expect(tags.title, PAGES[i]).toBeTruthy()
      expect(tags.description, PAGES[i]).toBeTruthy()
      expect(tags.h1, PAGES[i]).toBeTruthy()
      expect(tags.canonical, PAGES[i]).toBe(SITE_URL + PAGES[i])
      expect(tags.robots, PAGES[i]).toBe(LAUNCHED ? null : 'noindex')
    }
    for (const key of ['title', 'description', 'canonical', 'h1']) {
      expect(new Set(pages.map((tags) => tags[key])).size, key).toBe(PAGES.length)
    }
  })

  test('the 404 page is never indexed and has no canonical URL', async ({ request }) => {
    const response = await request.get('/no-such-tool/')
    expect(response.status()).toBe(404)
    const tags = await headTags(request, '/no-such-tool/')
    expect(tags.title).toBe('Page not found | Toolbox')
    expect(tags.robots).toBe('noindex')
    expect(tags.canonical).toBeNull()
  })

  test('robots.txt allows crawling; the sitemap exists only after launch', async ({ request }) => {
    const robots = await (await request.get('/robots.txt')).text()
    expect(robots).toContain('Allow: /')
    const sitemap = await request.get('/sitemap.xml')
    if (LAUNCHED) {
      expect(robots).toContain(`Sitemap: ${SITE_URL}/sitemap.xml`)
      expect(sitemap.status()).toBe(200)
      for (const path of PAGES)
        expect(await sitemap.text()).toContain(`<loc>${SITE_URL}${path}</loc>`)
    } else {
      expect(robots).not.toContain('Sitemap:')
      expect(sitemap.status()).toBe(404)
    }
  })

  test('every internal link to a page has a trailing slash', async ({ request }) => {
    // Every page links to every tool, so pages are fetched together and each
    // is checked with one assertion.
    const paths = [...PAGES, '/404.html']
    const pages = await Promise.all(paths.map((path) => request.get(path).then((r) => r.text())))
    pages.forEach((html, i) => {
      const hrefs = [...html.matchAll(/<a [^>]*href="(\/[^"]*)"/g)].map((m) => m[1])
      expect(hrefs.length, paths[i]).toBeGreaterThan(0)
      // The one link to a file, the licence notices, is no page.
      expect(
        hrefs.filter((href) => !href.endsWith('/') && href !== '/licenses.txt'),
        paths[i],
      ).toEqual([])
    })
  })

  test('without JavaScript a tool page still shows its heading, description and all tools', async ({
    browser,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false })
    const page = await context.newPage()
    await page.goto('/base64-encode/')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Base64 encode')
    await expect(page.getByText('Encode text to Base64')).toBeVisible()
    // The links of the folded categories are in the page too, only hidden.
    await expect(page.locator('#tool-list a')).toHaveCount(PAGES.length - 1)
    await expect(
      page.getByRole('navigation', { name: 'Tools', exact: true }).getByRole('link'),
    ).toHaveCount(76)
    await context.close()
  })
})

test.describe('privacy', () => {
  test('every page carries the Content Security Policy as the first tag in <head>', async ({
    request,
  }) => {
    for (const path of [...PAGES, '/404.html', '/__spa-fallback.html']) {
      const html = await (await request.get(path)).text()
      expect(html, path).toMatch(/<head><meta http-equiv="Content-Security-Policy" content="/)
    }
  })

  test('the browser blocks requests to other sites', async ({ page }) => {
    await page.goto('/')
    // Each attempt must be stopped by the policy itself (a violation event),
    // not by the network or cross-origin rules.
    const blocked = await page.evaluate(async () => {
      const violations = []
      document.addEventListener('securitypolicyviolation', (event) => {
        violations.push(event.effectiveDirective)
      })
      fetch('https://example.com/data', { mode: 'no-cors' }).catch(() => {})
      new Image().src = 'https://example.com/pixel.png'
      const frame = document.createElement('iframe')
      frame.src = 'https://example.com/'
      document.body.append(frame)
      await new Promise((resolve) => setTimeout(resolve, 500))
      frame.remove()
      return [...new Set(violations)].sort()
    })
    expect(blocked).toEqual(['connect-src', 'frame-src', 'img-src'])
  })

  test('nothing but the theme choice is stored, and no worker is registered', async ({ page }) => {
    await page.goto('/base64-encode/')
    await page.getByRole('textbox', { name: 'Filter tools' }).fill('base64')
    const dark = page.getByRole('radio', { name: 'Dark theme' })
    await page.locator(`label[for="${await dark.getAttribute('id')}"]`).click()
    await expect(dark).toBeChecked()
    const keys = await page.evaluate(() => [
      ...Object.keys(localStorage),
      ...Object.keys(sessionStorage),
      ...document.cookie.split(';').filter(Boolean),
    ])
    expect(keys).toEqual(['mantine-color-scheme-value'])
    const held = await page.evaluate(async () => ({
      worker: (await navigator.serviceWorker.getRegistration()) !== undefined,
      stores: await caches.keys(),
      databases: (await indexedDB.databases()).length,
    }))
    expect(held).toEqual({ worker: false, stores: [], databases: 0 })
  })
})

test('the licence notices of the bundled packages and data are served', async ({
  page,
  request,
}) => {
  await page.goto('/base64-encode/')
  const link = page.getByRole('link', { name: 'Third-party licenses' })
  await expect(link).toHaveAttribute('href', '/licenses.txt')
  const text = await (await request.get('/licenses.txt')).text()
  for (const part of [
    'Toolbox: licenses',
    'Copyright (c) 2026 Ante Konjevic',
    'react-dom ',
    'License: MIT',
    'License: Apache-2.0',
    'License: BSD-3-Clause',
    'License: ISC',
    'Glenn Chappell and Ian Chai',
    'UNICODE LICENSE V3',
    'creativecommons.org/licenses/by/3.0/us/',
    'This BIP falls under the MIT License.',
  ]) {
    expect(text, part).toContain(part)
  }
})

test('the theme is set before the page is drawn', async ({ request }) => {
  // The inline theme script must run before the stylesheet applies, so the
  // first paint already uses the right color scheme.
  const html = await (await request.get('/')).text()
  const head = html.slice(0, html.indexOf('</head>'))
  const themeScript = head.indexOf('<script data-mantine-script="true">')
  const stylesheet = head.indexOf('<link rel="stylesheet"')
  expect(themeScript).toBeGreaterThan(-1)
  expect(stylesheet).toBeGreaterThan(themeScript)
})
