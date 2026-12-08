// Extra browser steps for the ASN.1 parser (run by tests/e2e/tools.spec.js).
export default async function asn1Parser({ page, expect, expectAccessible }) {
  await page.getByRole('button', { name: 'Try this example' }).click()
  const tree = page.getByRole('region', { name: 'CERTIFICATE, PEM, 522 bytes' })
  await expect(tree).toContainText('OBJECT IDENTIFIER 2.5.29.17 subjectAltName')
  await expectAccessible(page)

  // Branches fold and unfold like any disclosure.
  const branch = tree.locator('summary').first()
  await expect(tree.getByText('2.5.4.3 commonName').first()).toBeVisible()
  await branch.click()
  await expect(tree.getByText('2.5.4.3 commonName').first()).toBeHidden()

  await page.getByRole('textbox', { name: /ASN.1 data/ }).fill('30 05 00')
  await expect(page.locator('[data-tool-error]')).toHaveText(/ends inside the value/)
}
