// Extra browser steps for the diff checker (run by tests/e2e/tools.spec.js).
export default async function diffChecker({ page, expect, expectAccessible }) {
  const summary = page.locator('[data-output="summary"]')
  await page
    .getByRole('textbox', { name: 'Original text', exact: true })
    .fill('Shopping list\n\nmilk\nbread\n2 apples\ncoffee')
  await page
    .getByRole('textbox', { name: 'Changed text', exact: true })
    .fill('Shopping list\n\nmilk\n3 green apples\ncoffee\ntea')
  await expect(summary).toHaveText('2 lines removed, 2 lines added, 4 lines unchanged.')
  const comparison = page.getByRole('region', { name: 'Comparison' })
  await expect(comparison.locator('[data-type="removed"]')).toHaveCount(2)
  await expect(comparison.locator('[data-type="added"]')).toHaveCount(2)
  await expect(comparison.locator('ins span')).toHaveText('3 green')
  await expectAccessible(page)

  const hide = page.getByRole('switch', {
    name: 'Hide unchanged lines, except 3 around each change',
  })
  await hide.click({ force: true })
  await expect(hide).toBeChecked()
  await expect(comparison.locator('[data-type="same"]')).toHaveCount(4)

  await page.getByRole('button', { name: 'Try this example' }).click()
  await expect(summary).toHaveText('2 lines removed, 2 lines added, 4 lines unchanged.')
  await page
    .getByRole('textbox', { name: 'Changed text', exact: true })
    .fill('Shopping list\n\nmilk\nbread\n2 apples\ncoffee')
  await expect(summary).toHaveText('The two texts are the same.')
  await expect(comparison).toHaveCount(0)
}
