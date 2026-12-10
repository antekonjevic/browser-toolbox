// Browser steps for the keycode viewer (run by tests/e2e/tools.spec.js).
export default async function keycodeViewer({ page, expect, expectAccessible }) {
  const area = page.locator('[data-capture]')
  const shown = (id) => page.locator(`[data-output="${id}"]`)

  await area.click()
  await expect(page.getByText('Press any key. Tab moves on to the rest of the page.')).toBeVisible()
  await page.keyboard.press('KeyA')
  await expect(shown('key')).toHaveText('a')
  await expect(shown('code')).toHaveText('KeyA')
  await expect(shown('keyCode')).toHaveText('65')
  await expect(shown('location')).toHaveText('0 (Standard)')
  await expect(shown('modifiers')).toHaveText('—')

  await page.keyboard.press('Shift+ArrowUp')
  await expect(shown('key')).toHaveText('ArrowUp')
  await expect(shown('modifiers')).toHaveText('Shift')
  await expect(page.getByRole('textbox', { name: 'Test for this key in code' })).toHaveValue(
    /if \(event\.shiftKey && event\.code === 'ArrowUp'\) \{/,
  )
  // The space bar does not scroll the page while the area has the focus.
  const before = await page.evaluate(() => window.scrollY)
  await page.keyboard.press('Space')
  await expect(shown('key')).toHaveText('" " (a space)')
  expect(await page.evaluate(() => window.scrollY)).toBe(before)
  await expect(shown('history').locator('tbody tr')).toHaveCount(3)
  await expectAccessible(page)

  // Tab is shown, and still moves on.
  await page.keyboard.press('Tab')
  await expect(shown('key')).toHaveText('Tab')
  await expect(area).not.toBeFocused()
}
