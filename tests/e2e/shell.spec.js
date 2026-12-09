// The shell's behaviour: sidebar, search, theme, mobile menu, trailing
// slashes, the 404 page and recovery from failed loads.
import { axeViolations, expect, expectAccessible, expectNoProblems, test } from './fixtures.js'

const heading = (page) => page.getByRole('heading', { level: 1 })
const sidebar = (page) => page.getByRole('navigation', { name: 'Tools', exact: true })

// Mantine keeps the real radio inputs out of view; people click their labels.
async function chooseTheme(page, name) {
  const radio = page.getByRole('radio', { name })
  await page.locator(`label[for="${await radio.getAttribute('id')}"]`).click()
  await expect(radio).toBeChecked()
}

test.describe('sidebar', () => {
  test('links to tools, marks the current one, and filters', async ({ page, problems }) => {
    await page.goto('/')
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

  test('folds a category, and opens it again for a tool found by search', async ({
    page,
    problems,
  }) => {
    await page.goto('/')
    const toggle = sidebar(page).getByRole('button', { name: /^Encoding and decoding/ })
    const link = sidebar(page).getByRole('link', { name: 'Base64 encode', exact: true })
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await expect(link).toBeVisible()

    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await expect(link).toBeHidden()
    await expectAccessible(page)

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

  test('opens from the header button and the home page button', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Search' }).click()
    await expect(page.getByRole('textbox', { name: 'Search tools' })).toBeVisible()
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Find a tool' }).click()
    await expect(page.getByRole('textbox', { name: 'Search tools' })).toBeVisible()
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
    await expect(sidebar(page).getByRole('link', { name: 'Base64 encode' })).not.toBeInViewport()

    await page.getByRole('button', { name: 'Open tool list' }).click()
    await expect(nav).not.toHaveAttribute('inert')
    expect(await axeViolations(page)).toEqual([])

    await sidebar(page).getByRole('link', { name: 'Base64 encode' }).click()
    await expect(heading(page)).toHaveText('Base64 encode')
    await expect(nav).toHaveAttribute('inert', '')
    expectNoProblems(problems)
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
    const reloaded = page.waitForEvent('load')
    await sidebar(page).getByRole('link', { name: 'Base64 encode' }).click()
    await reloaded
    await expect(page).toHaveURL('/')
    await expect(heading(page)).toHaveText('Toolbox')

    await page.unroute('**/assets/page-*.js')
    await sidebar(page).getByRole('link', { name: 'Base64 encode' }).click()
    await expect(heading(page)).toHaveText('Base64 encode')
  })
})
