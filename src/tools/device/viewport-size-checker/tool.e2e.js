// Browser steps for the viewport size checker (run by tests/e2e/tools.spec.js).
export default async function viewportSizeChecker({ page, expect, expectAccessible }) {
  const shown = (id) => page.locator(`[data-output="${id}"]`)
  const sizes = () =>
    page.evaluate(() => ({
      inner: `${window.innerWidth} × ${window.innerHeight}`,
      client: `${document.documentElement.clientWidth} × ${document.documentElement.clientHeight}`,
      width: document.documentElement.clientWidth,
    }))

  const first = await sizes()
  await expect(shown('viewport')).toHaveText(first.inner)
  await expect(shown('layout')).toHaveText(first.client)
  await expect(shown('pinch')).toHaveText('None')
  await expectAccessible(page)

  // The numbers follow the window.
  await page.setViewportSize({ width: 600, height: 900 })
  await expect(shown('viewport')).toHaveText('600 × 900')
  await expect(shown('orientation')).toHaveText('Portrait')
  await expect(shown('bootstrap')).toHaveText('sm (576 px and up)')
  await expect(shown('tailwind')).toHaveText('below sm (under 640 px)')
  const narrow = await sizes()
  await expect(page.getByRole('textbox', { name: 'To paste into a message' })).toHaveValue(
    new RegExp(`@media \\(min-width: ${narrow.width}px\\) \\{`),
  )

  await page.setViewportSize({ width: 1300, height: 700 })
  await expect(shown('viewport')).toHaveText('1300 × 700')
  await expect(shown('orientation')).toHaveText('Landscape')
  await expect(shown('tailwind')).toHaveText('xl (1280 px and up)')
}
