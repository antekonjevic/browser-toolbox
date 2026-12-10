// Browser steps for the keyboard test (run by tests/e2e/tools.spec.js).
export default async function keyboardTest({ page, expect, expectAccessible }) {
  const area = page.locator('[data-capture]')
  const shown = (id) => page.locator(`[data-output="${id}"]`)
  const key = (code) => page.locator(`[data-code="${code}"]`)

  await expect(page.locator('[data-code]')).toHaveCount(104)
  await area.click()
  await expect(page.getByText(/^Press every key\./)).toBeVisible()

  // A key is marked while it is down, and stays marked once it is up.
  await page.keyboard.down('KeyA')
  await expect(key('KeyA')).toHaveAttribute('data-state', 'held')
  await page.keyboard.down('ShiftLeft')
  await expect(shown('held')).toHaveText('2')
  await page.keyboard.up('KeyA')
  await page.keyboard.up('ShiftLeft')
  await expect(key('KeyA')).toHaveAttribute('data-state', 'seen')
  await expect(key('ShiftLeft')).toHaveAttribute('data-state', 'seen')
  await expect(key('ShiftRight')).toHaveAttribute('data-state', 'new')
  await expect(shown('most')).toHaveText('2')
  await expect(shown('tested')).toHaveText('2 of 104')

  // Keys that would scroll or reload the page do neither while the keyboard has the focus.
  const before = await page.evaluate(() => window.scrollY)
  await page.keyboard.press('Space')
  await page.keyboard.press('PageDown')
  await page.keyboard.press('F5')
  await expect(shown('code')).toHaveText('F5')
  await expect(shown('tested')).toHaveText('5 of 104')
  expect(await page.evaluate(() => window.scrollY)).toBe(before)
  await expect(page.getByRole('textbox', { name: 'Keys still to press' })).toHaveValue(
    /^Not pressed yet \(99\): Escape, F1, /,
  )
  await expectAccessible(page)

  // The keyboard is wider than a phone: it scrolls in its frame, not the page.
  await page.setViewportSize({ width: 390, height: 800 })
  // (The sidebar takes a moment to slide away.)
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ),
    )
    .toBeLessThanOrEqual(0)
  await page.setViewportSize({ width: 1280, height: 720 })

  // Tab is marked, and still moves on.
  await area.focus()
  await page.keyboard.press('Tab')
  await expect(key('Tab')).toHaveAttribute('data-state', 'seen')
  await expect(area).not.toBeFocused()

  await page.getByRole('button', { name: 'Start again' }).click()
  await expect(shown('tested')).toHaveText('0 of 104')
}
