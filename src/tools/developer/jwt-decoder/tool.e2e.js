// Extra browser steps for the JWT decoder (run by tests/e2e/tools.spec.js).
export default async function jwtDecoder({ page, expect, expectAccessible }) {
  await page.getByRole('button', { name: 'Try this example' }).click()
  await expect(page.getByText(/^Not expired: it expires in \d+ years?\.$/)).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'Payload', exact: true })).toHaveValue(
    /"name": "Ada Lovelace"/,
  )
  await expect(page.locator('[data-claim="exp"]')).toContainText('2036-01-01 00:00:00 UTC')
  await expectAccessible(page)

  await page.getByRole('textbox', { name: 'JWT', exact: true }).fill('a.b.c.d.e')
  await expect(page.locator('[data-tool-error]')).toHaveText(/encrypted token \(JWE\)/)
}
