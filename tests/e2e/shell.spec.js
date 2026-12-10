// The shell's behaviour: sidebar, search, theme, mobile menu, trailing
// slashes, the 404 page and recovery from failed loads.
import { axeViolations, expect, expectAccessible, expectNoProblems, test } from './fixtures.js'

const heading = (page) => page.getByRole('heading', { level: 1 })
const sidebar = (page) => page.getByRole('navigation', { name: 'Tools', exact: true })
const category = (page, name) => sidebar(page).getByRole('button', { name: new RegExp(`^${name}`) })

// Mantine keeps the real radio inputs out of view; people click their labels.
async function chooseTheme(page, name) {
  const radio = page.getByRole('radio', { name })
  await page.locator(`label[for="${await radio.getAttribute('id')}"]`).click()
  await expect(radio).toBeChecked()
}

test.describe('sidebar', () => {
  test('links to tools, marks the current one, and filters', async ({ page, problems }) => {
    await page.goto('/')
    await category(page, 'Encoding and decoding').click()
    await sidebar(page).getByRole('link', { name: 'Base64 decode' }).click()
    await expect(page).toHaveURL('/base64-decode/')
    await expect(heading(page)).toHaveText('Base64 decode')
    await expect(sidebar(page).getByRole('link', { name: 'Base64 decode' })).toHaveAttribute(
      'aria-current',
      'page',
    )

    await page.getByRole('textbox', { name: 'Filter tools' }).fill('atob')
    await expect(sidebar(page).getByRole('link')).toHaveText(['Base64 decode'])
    await page.getByRole('textbox', { name: 'Filter tools' }).fill('nothing like this')
    await expect(sidebar(page).getByRole('status')).toHaveText(/No tools match/)
    expectNoProblems(problems)
  })

  test('starts folded, unfolds a category, and opens one for a tool found by search', async ({
    page,
    problems,
  }) => {
    await page.goto('/')
    const toggle = category(page, 'Encoding and decoding')
    const link = sidebar(page).getByRole('link', { name: 'Base64 encode', exact: true })
    await expect(sidebar(page).getByRole('button', { expanded: true })).toHaveCount(0)
    await expect(sidebar(page).getByRole('link')).toHaveCount(0)

    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await expect(link).toBeVisible()
    await expectAccessible(page)
    await toggle.click()
    await expect(link).toBeHidden()

    // The filter looks inside folded categories too.
    await page.getByRole('textbox', { name: 'Filter tools' }).fill('btoa')
    await expect(sidebar(page).getByRole('link')).toHaveText(['Base64 encode'])
    await page.getByRole('button', { name: 'Clear filter' }).click()
    await expect(link).toBeHidden()

    await page.keyboard.press('Control+K')
    await page.getByRole('textbox', { name: 'Search tools' }).fill('btoa')
    await page.getByRole('button', { name: /Base64 encode/ }).click()
    await expect(page).toHaveURL('/base64-encode/')
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await expect(link).toHaveAttribute('aria-current', 'page')
    expectNoProblems(problems)
  })

  test('a tool page arrives with only its own category open and its link in view', async ({
    page,
    request,
  }) => {
    // In the page as the server sends it, before any script runs.
    const html = await (await request.get('/webcam-test/')).text()
    expect(html.match(/aria-expanded="true"/g)).toHaveLength(1)
    expect(html).toMatch(/aria-expanded="true" aria-controls="category-device-tools"/)

    await page.goto('/webcam-test/')
    await expect(sidebar(page).getByRole('button', { expanded: true })).toHaveText(
      /^Device and screen tests/,
    )
    await expect(sidebar(page).getByRole('link', { name: 'Webcam test' })).toBeInViewport({
      ratio: 1,
    })

    // A tool further down, opened from the search: its link is brought into view.
    await page.keyboard.press('Control+K')
    await page.getByRole('textbox', { name: 'Search tools' }).fill('zlib decompress')
    await page.getByRole('button', { name: /^Zlib decompress/ }).click()
    await expect(page).toHaveURL('/zlib-decompress/')
    await expect(sidebar(page).getByRole('link', { name: 'Zlib decompress' })).toBeInViewport({
      ratio: 1,
    })
  })

  test('links a tool to its inverse', async ({ page }) => {
    await page.goto('/base64-encode/')
    await page.getByRole('link', { name: 'Switch to Base64 decode' }).click()
    await expect(heading(page)).toHaveText('Base64 decode')
  })
})

test.describe('search', () => {
  test('opens with Ctrl+K, finds tools by keyword and opens them', async ({ page, problems }) => {
    await page.goto('/')
    await page.keyboard.press('Control+K')
    const search = page.getByRole('textbox', { name: 'Search tools' })
    await expect(search).toBeFocused()

    expect(await axeViolations(page)).toEqual([])

    await search.fill('btoa')
    await page.getByRole('button', { name: /Base64 encode/ }).click()
    await expect(page).toHaveURL('/base64-encode/')
    await expect(heading(page)).toHaveText('Base64 encode')
    expectNoProblems(problems)
  })

  test('puts the tools whose title starts with the query first', async ({ page }) => {
    await page.goto('/')
    await page.keyboard.press('Control+K')
    await page.getByRole('textbox', { name: 'Search tools' }).fill('sha')
    const results = page.locator('[data-spotlight-action] , .mantine-Spotlight-action')
    await expect(results.first()).toContainText('SHA-1 hash generator')
    await expect(results.nth(3)).toContainText('SHA-512 hash generator')
    await page.getByRole('textbox', { name: 'Search tools' }).fill('tax')
    await expect(results.first()).toContainText('Reverse sales tax calculator')
  })

  test('opens from the header button and the home page button', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Search' }).click()
    await expect(page.getByRole('textbox', { name: 'Search tools' })).toBeVisible()
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Find a tool' }).click()
    await expect(page.getByRole('textbox', { name: 'Search tools' })).toBeVisible()
  })
})

test.describe('home page', () => {
  test('a category card opens that category in the tool list', async ({ page, problems }) => {
    await page.goto('/')
    const card = page.getByRole('region', { name: 'Hashes and checksums' }).last()
    await expect(card.getByRole('link')).toHaveText([
      'SHA-256 hash generator',
      'MD5 hash generator',
      'File hash generator',
    ])
    await card.getByRole('button', { name: /^All \d+ tools/ }).click()
    const toggle = category(page, 'Hashes and checksums')
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await expect(toggle).toBeFocused()
    await expect(toggle).toBeInViewport({ ratio: 0.9 })
    await expect(sidebar(page).getByRole('link', { name: 'CRC32 calculator' })).toBeVisible()
    await expectAccessible(page)

    await card.getByRole('link', { name: 'MD5 hash generator' }).click()
    await expect(heading(page)).toHaveText('MD5 hash generator')
    expectNoProblems(problems)
  })
})

test.describe('theme', () => {
  test('switches and remembers the choice', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' })
    await page.goto('/')
    const html = page.locator('html')
    await expect(html).toHaveAttribute('data-mantine-color-scheme', 'light')

    await chooseTheme(page, 'Dark theme')
    await expect(html).toHaveAttribute('data-mantine-color-scheme', 'dark')
    await page.reload()
    await expect(html).toHaveAttribute('data-mantine-color-scheme', 'dark')

    await chooseTheme(page, 'System theme')
    await expect(html).toHaveAttribute('data-mantine-color-scheme', 'light')
  })
})

test.describe('small screens', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('the tool list opens from the menu button and closes after choosing', async ({
    page,
    problems,
  }) => {
    await page.goto('/')
    const nav = page.locator('#tool-list')
    // Closed: out of view, and out of the keyboard order.
    await expect(nav).toHaveAttribute('inert', '')
    await expect(page.getByRole('textbox', { name: 'Filter tools' })).not.toBeInViewport()

    await page.getByRole('button', { name: 'Open tool list' }).click()
    await expect(nav).not.toHaveAttribute('inert')
    expect(await axeViolations(page)).toEqual([])

    await category(page, 'Encoding and decoding').click()
    await sidebar(page).getByRole('link', { name: 'Base64 encode' }).click()
    await expect(heading(page)).toHaveText('Base64 encode')
    await expect(nav).toHaveAttribute('inert', '')
    expectNoProblems(problems)
  })

  test('a category card opens the tool list at that category', async ({ page }) => {
    await page.goto('/')
    const nav = page.locator('#tool-list')
    await page
      .getByRole('region', { name: 'Fun and games' })
      .getByRole('button', { name: /^All \d+ tools/ })
      .click()
    await expect(nav).not.toHaveAttribute('inert')
    await expect(category(page, 'Fun and games')).toBeFocused()
    await expect(sidebar(page).getByRole('link', { name: 'Chess clock' })).toBeInViewport()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  })

  test('the home page and the 404 page fit a screen of 320 px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 })
    for (const path of ['/', '/no-such-tool/']) {
      await page.goto(path)
      await expect(heading(page)).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBe(320)
    }
  })

  test('the header fits and search opens from its icon button', async ({ page }) => {
    await page.goto('/')
    const header = page.locator('header')
    expect(await header.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
    await page.getByRole('button', { name: 'Search', exact: true }).click()
    await expect(page.getByRole('textbox', { name: 'Search tools' })).toBeVisible()
  })
})

test.describe('addresses', () => {
  // These check what the server answers. With the service worker active,
  // every later navigation would be answered with the stored shell instead.
  test.use({ serviceWorkers: 'block' })

  test('a tool address without the slash redirects to the slashed one', async ({ page }) => {
    const response = await page.goto('/base64-encode')
    expect(response.url()).toMatch(/\/base64-encode\/$/)
    await expect(heading(page)).toHaveText('Base64 encode')
  })

  test('an unknown address shows the 404 page with suggestions', async ({ page, problems }) => {
    const response = await page.goto('/base64-encod/')
    expect(response.status()).toBe(404)
    await expect(heading(page)).toHaveText('Page not found')
    await expect(page.getByRole('link', { name: 'Base64 encode' }).last()).toBeVisible()
    await expect(page.locator('main').getByRole('link', { name: 'Base64 encode' })).toHaveAttribute(
      'href',
      '/base64-encode/',
    )
    expect(await axeViolations(page)).toEqual([])
    // Chrome logs the page's own 404 status; that is the only message allowed.
    expect(problems.consoleErrors).toEqual([
      'Failed to load resource: the server responded with a status of 404 (Not Found)',
    ])
    expectNoProblems({ ...problems, consoleErrors: [] })
  })

  test('an unknown address without the slash gets one, deeper ones also 404', async ({ page }) => {
    await page.goto('/no-such-tool')
    await expect(page).toHaveURL('/no-such-tool/')
    await expect(heading(page)).toHaveText('Page not found')

    const response = await page.goto('/a/b/c/')
    expect(response.status()).toBe(404)
    await expect(heading(page)).toHaveText('Page not found')
  })
})

test.describe('failed loads', () => {
  // Without the service worker, so the blocked file can't come from its store.
  test.use({ serviceWorkers: 'block' })

  // React Router's own recovery: when a page's code can't be downloaded (for
  // example, removed by a newer deploy), it reloads the current page, which
  // then links to the new files. Tool code falls back to the "This page could
  // not load" screen instead (tests/e2e/tools.spec.js).
  test('a page whose code cannot be downloaded reloads instead of breaking', async ({ page }) => {
    await page.goto('/')
    await page.route('**/assets/page-*.js', (route) => route.abort())
    await category(page, 'Encoding and decoding').click()
    const reloaded = page.waitForEvent('load')
    await sidebar(page).getByRole('link', { name: 'Base64 encode' }).click()
    await reloaded
    await expect(page).toHaveURL('/')
    await expect(heading(page)).toHaveText('Toolbox')

    await page.unroute('**/assets/page-*.js')
    await category(page, 'Encoding and decoding').click()
    await sidebar(page).getByRole('link', { name: 'Base64 encode' }).click()
    await expect(heading(page)).toHaveText('Base64 encode')
  })
})
