// Extra browser steps for the bcrypt checker (run by tests/e2e/tools.spec.js).
export default async function bcryptChecker({ page, expect, expectAccessible }) {
  await page.getByRole('button', { name: 'Try this example' }).click()
  const verdict = page.locator('[data-output="verdict"]')
  await expect(verdict).toContainText('Match')
  await expect(verdict).toContainText('version 2b with cost 10')
  await expectAccessible(page)

  await page.getByRole('textbox', { name: 'Password', exact: true }).fill('wrong password')
  await expect(verdict).toContainText('No match')
  await expectAccessible(page)

  await page.getByRole('textbox', { name: 'Bcrypt hash', exact: true }).fill('$2b$10$short')
  await expect(page.locator('[data-tool-error]')).toHaveText(/This is not a bcrypt hash/)
}
