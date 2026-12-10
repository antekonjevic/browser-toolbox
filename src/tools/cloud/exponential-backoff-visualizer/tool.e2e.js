// Extra browser steps for the backoff visualizer (run by tests/e2e/tools.spec.js).
export default async function backoffVisualizer({ page, expect, expectAccessible }) {
  const result = (id) => page.locator(`[data-output="${id}"]`)
  const rows = page.locator('[data-retry]')
  // The page starts with full jitter: eight waits, each inside its range.
  await expect(rows).toHaveCount(8)
  await expect(result('mostTotal')).toHaveText('25.5 seconds')
  await expect(rows.nth(3).locator('td span').first()).toHaveText('0 ms to 800 ms')
  await expectAccessible(page)

  await page.getByRole('button', { name: 'Try this example' }).click()
  await expect(result('total')).toHaveText('25.5 seconds')
  await expect(rows.nth(7).locator('td').first()).toHaveText('12.8 seconds')
  await expect(page.getByRole('textbox', { name: 'Schedule' })).toHaveValue(
    /^Retry 1: wait 100 ms, 100 ms in all\n/,
  )
  // The longest wait fills the width, and the one before it half of that.
  const width = async (row) => (await rows.nth(row).locator('span').last().boundingBox()).width
  expect((await width(6)) / (await width(7))).toBeCloseTo(0.5, 1)

  await page.getByRole('textbox', { name: 'Longest wait' }).fill('1000')
  await expect(result('capped')).toHaveText('At retry 5')
  await expect(result('total')).toHaveText('5.5 seconds')
}
