// Offline use is a switch at the bottom of every page. Off, nothing is stored
// ahead; on, the whole site is stored and works without a connection.
import { expect, expectAccessible, expectNoProblems, test } from './fixtures.js'

const heading = (page) => page.getByRole('heading', { level: 1 })
const offlineSwitch = (page) => page.getByRole('switch', { name: 'Offline use' })
const STORED = /^All \d+ tools are stored in this browser/

const flip = (page) => offlineSwitch(page).click()

/** What the browser holds for the site: whether a worker is registered, and the names of its stores. */
const held = (page) =>
  page.evaluate(async () => ({
    worker: (await navigator.serviceWorker.getRegistration()) !== undefined,
    stores: await caches.keys(),
  }))

test('a visit stores nothing ahead and registers no worker', async ({ page, context }) => {
  await page.goto('/')
  await expect(offlineSwitch(page)).not.toBeChecked()
  await expect(page.getByText(/^Keeps all \d+ tools in this browser, about \d+ MB/)).toBeVisible()
  await page.goto('/base64-encode/')
  await expect(offlineSwitch(page)).not.toBeChecked()
  expect(await held(page)).toEqual({ worker: false, stores: [] })

  await context.setOffline(true)
  await expect(page.goto('/base64-decode/')).rejects.toThrow()
})

test('switched on, the whole site is stored and unvisited pages open offline', async ({
  page,
  context,
  problems,
}) => {
  await page.goto('/')
  await flip(page)
  await expect(offlineSwitch(page)).toBeChecked()
  await expect(page.getByText(STORED)).toBeVisible({ timeout: 30_000 })
  await expect(page.getByRole('progressbar')).toHaveCount(0)
  await expectAccessible(page)
  const now = await held(page)
  expect(now.worker).toBe(true)
  expect(now.stores).toHaveLength(1)

  await context.setOffline(true)

  await page.goto('/base64-decode/')
  await expect(heading(page)).toHaveText('Base64 decode')
  await expect(page).toHaveTitle('Base64 decode | Toolbox')
  // The tool's own code comes from the store too.
  await page.getByRole('textbox', { name: 'Base64', exact: true }).fill('aGVsbG8=')
  await expect(page.getByRole('textbox', { name: 'Text', exact: true })).toHaveValue('hello')
  // The choice is still on after a load: the worker is the memory of it.
  await expect(offlineSwitch(page)).toBeChecked()

  await page.goto('/no-such-tool/')
  await expect(heading(page)).toHaveText('Page not found')

  await page.goto('/')
  await expect(heading(page)).toHaveText('Toolbox')
  expectNoProblems(problems)
})

test('switched off again, the worker and its store are gone', async ({ page, context }) => {
  await page.goto('/')
  await flip(page)
  await expect(page.getByText(STORED)).toBeVisible({ timeout: 30_000 })

  await flip(page)
  await expect(offlineSwitch(page)).not.toBeChecked()
  await expect.poll(() => held(page)).toEqual({ worker: false, stores: [] })

  await page.reload()
  await expect(offlineSwitch(page)).not.toBeChecked()
  await context.setOffline(true)
  await expect(page.goto('/base64-decode/')).rejects.toThrow()
})

test('a download that fails says so, keeps what arrived and goes on when switched on again', async ({
  page,
}) => {
  await page.goto('/')
  // One file of the site cannot be fetched, neither at the first try nor the second.
  const refused = []
  await page.context().route(/\/assets\/View-[^/]*\.js$/, (route) => {
    refused.push(route.request().url())
    return route.abort()
  })
  await flip(page)
  await expect(page.getByRole('alert')).toHaveText(
    'The download did not finish. What arrived is kept: switch on again to go on.',
    { timeout: 30_000 },
  )
  await expect(offlineSwitch(page)).not.toBeChecked()
  expect(refused.length).toBeGreaterThan(0)
  const partial = await page.evaluate(async () => {
    const [name] = await caches.keys()
    return (await (await caches.open(name)).keys()).length
  })
  expect(partial).toBeGreaterThan(0)

  await page.context().unroute(/\/assets\/View-[^/]*\.js$/)
  await flip(page)
  await expect(page.getByText(STORED)).toBeVisible({ timeout: 30_000 })
  await expect(page.getByRole('alert')).toHaveCount(0)
  const whole = await page.evaluate(async () => {
    const [name] = await caches.keys()
    return (await (await caches.open(name)).keys()).length
  })
  expect(whole).toBeGreaterThan(partial)
})

test('files that are not pages are not answered with the shell', async ({ page, request }) => {
  await page.goto('/')
  await flip(page)
  await expect(page.getByText(STORED)).toBeVisible({ timeout: 30_000 })
  const response = await page.goto('/robots.txt')
  expect(await response.text()).toBe(await (await request.get('/robots.txt')).text())
})
