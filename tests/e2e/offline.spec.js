// After one visit the whole site works offline.
import { expect, test } from './fixtures.js'

const heading = (page) => page.getByRole('heading', { level: 1 })

test('after one visit, unvisited pages open offline', async ({ page, context }) => {
  await page.goto('/')
  // The worker takes control only after it has stored every file.
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null)

  await context.setOffline(true)

  await page.goto('/base64-decode/')
  await expect(heading(page)).toHaveText('Base64 decode')
  await expect(page).toHaveTitle('Base64 decode | Toolbox')

  await page.goto('/no-such-tool/')
  await expect(heading(page)).toHaveText('Page not found')

  await page.goto('/')
  await expect(heading(page)).toHaveText('Toolbox')
})

test('files that are not pages are not answered with the shell', async ({ page, request }) => {
  await page.goto('/')
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
  const response = await page.goto('/robots.txt')
  expect(await response.text()).toBe(await (await request.get('/robots.txt')).text())
})
