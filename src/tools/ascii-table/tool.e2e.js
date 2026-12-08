// Extra browser steps for the ASCII table (run by tests/e2e/tools.spec.js).
export default async function asciiTable({ page, expect, expectAccessible }) {
  const rows = page.getByRole('table').locator('tbody tr')
  await expect(rows).toHaveCount(128)
  await page.getByRole('textbox', { name: 'Filter', exact: true }).fill('escape')
  await expect(rows).toHaveCount(2)
  await expect(rows.first()).toContainText('Data link escape')
  await expect(rows.last()).toContainText('ESC')
  await expect(page.locator('[data-output="count"]')).toHaveText('2 of 128 characters')
  await expectAccessible(page)
}
