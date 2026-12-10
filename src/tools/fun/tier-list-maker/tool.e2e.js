// Browser steps for the tier list maker (run by tests/e2e/tools.spec.js).
export default async function tierListMaker({ page, expect, expectAccessible }) {
  const row = (name) => page.getByRole('group', { name, exact: true })
  const items = (name) => row(name).getByRole('listitem')
  const item = (name) => page.getByRole('button', { name, exact: true })
  const place = (where) =>
    page.getByRole('button', { name: `${where}: move the selected item here`, exact: true })
  const count = page.locator('[data-output="count"]')

  await expect(count).toHaveText('Nothing to rank yet.')
  await expectAccessible(page)
  await page.getByRole('textbox', { name: 'New items' }).fill('Tea, Coffee, Water, Juice')
  await page.getByRole('textbox', { name: 'New items' }).press('Enter')
  await expect(items('Not ranked')).toHaveText(['Tea', 'Coffee', 'Water', 'Juice'])

  // With the keyboard: select an item, then press a tier's letter.
  await item('Coffee').focus()
  await page.keyboard.press('Enter')
  await expect(item('Coffee')).toHaveAttribute('aria-pressed', 'true')
  await place('S').focus()
  await page.keyboard.press('Enter')
  await expect(items('Tier S')).toHaveText(['Coffee'])
  await expect(page.locator('[data-output="announcement"]')).toHaveText('Coffee is now in tier S.')

  // With the mouse: drag an item into a row.
  await item('Water').dragTo(row('Tier A'))
  await expect(items('Tier A')).toHaveText(['Water'])
  await item('Tea').dragTo(row('Tier S'))
  await expect(items('Tier S')).toHaveText(['Coffee', 'Tea'])
  await item('Water').dragTo(row('Not ranked'))
  await expect(items('Not ranked')).toHaveText(['Juice', 'Water'])
  await expect(count).toHaveText('4 items, 2 ranked.')
  await item('Juice').click()
  await expectAccessible(page)

  await page.getByRole('button', { name: 'Delete the selected item' }).click()
  await expect(item('Juice')).toHaveCount(0)
  await page.getByRole('button', { name: 'Start over' }).click()
  await expect(items('Not ranked')).toHaveText(['Coffee', 'Tea', 'Water'])
  await expect(items('Tier S')).toHaveCount(0)

  await page.getByRole('button', { name: 'Try this example' }).click()
  await expect(items('Not ranked')).toHaveCount(6)
  // A phone: the board stays inside the screen.
  await page.setViewportSize({ width: 320, height: 700 })
  // (The site's menu slides away first, so the width is asked for until it has settled.)
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
    .toBeLessThanOrEqual(320)
}
