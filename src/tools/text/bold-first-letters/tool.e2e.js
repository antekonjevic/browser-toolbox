// Extra browser steps for the bold first letters page (run by tests/e2e/tools.spec.js).
export default async function boldFirstLetters({ page, expect, expectAccessible }) {
  const preview = page.locator('[data-output="preview"]')
  await page.getByRole('button', { name: 'Try this example' }).click()
  await expect(preview).toHaveText('Reading is easier when the eye has an anchor in every word.')
  await expect(preview.locator('b')).toHaveCount(12)
  // The bold parts really are bold.
  expect(
    await preview
      .locator('b')
      .first()
      .evaluate((part) => Number(getComputedStyle(part).fontWeight)),
  ).toBeGreaterThanOrEqual(700)
  await expect(page.getByRole('textbox', { name: 'As Markdown', exact: true })).toHaveValue(
    /^\*\*Read\*\*ing \*\*i\*\*s /,
  )
  await expectAccessible(page)

  await page
    .getByRole('combobox', { name: 'Bold part of each word' })
    .selectOption({ label: 'Short: about a third' })
  await expect(preview.locator('b').first()).toHaveText('Rea')
}
