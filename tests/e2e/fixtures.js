import AxeBuilder from '@axe-core/playwright'
import { test as base, expect } from '@playwright/test'

/**
 * Adds `problems` to every test: console errors, uncaught page errors and any
 * request to another host. A test ends by expecting all three to be empty.
 */
export const test = base.extend({
  problems: async ({ page, baseURL }, use) => {
    const ownOrigin = new URL(baseURL).origin
    const problems = { consoleErrors: [], pageErrors: [], foreignRequests: [] }

    page.on('console', (message) => {
      if (message.type() === 'error') problems.consoleErrors.push(message.text())
    })
    page.on('pageerror', (error) => problems.pageErrors.push(error.message))
    page.on('request', (request) => {
      const url = new URL(request.url())
      if (['http:', 'https:'].includes(url.protocol) && url.origin !== ownOrigin) {
        problems.foreignRequests.push(request.url())
      }
    })

    await use(problems)
  },
})

export { expect }

export function expectNoProblems(problems) {
  expect(problems).toEqual({ consoleErrors: [], pageErrors: [], foreignRequests: [] })
}

// The accessibility rules every page must pass.
export const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

/** Runs the accessibility check on the page as it is now, in the current theme. */
export async function axeViolations(page) {
  return (await new AxeBuilder({ page }).withTags(WCAG).analyze()).violations
}

/**
 * Checks the page as it is now in both themes, for states a page reaches only
 * after input (a decoded token, a tree). Ends in the theme it started in.
 */
export async function expectAccessible(page) {
  const html = page.locator('html')
  const start = await html.getAttribute('data-mantine-color-scheme')
  // Colors fade for 200 ms when the theme changes; axe must see where they end.
  const still = await page.addStyleTag({
    content: '*, *::before, *::after { transition: none !important; animation: none !important; }',
  })
  for (const colorScheme of start === 'dark' ? ['dark', 'light'] : ['light', 'dark']) {
    await page.emulateMedia({ colorScheme })
    await expect(html).toHaveAttribute('data-mantine-color-scheme', colorScheme)
    expect(await axeViolations(page), `accessibility in ${colorScheme}`).toEqual([])
  }
  await page.emulateMedia({ colorScheme: start })
  await still.evaluate((node) => node.remove())
}
