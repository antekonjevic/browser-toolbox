// Extra browser steps for the .env diff (run by tests/e2e/tools.spec.js).
export default async function envDiff({ page, expect, expectAccessible }) {
  await page.getByRole('button', { name: 'Try this example' }).click()
  const output = page.getByRole('textbox', { name: 'Comparison' })
  await expect(output).toHaveValue(/Only in the second file \(1\):\n {2}API_KEY/)
  await expect(output).not.toHaveValue(/8080/)
  await page.getByRole('switch', { name: 'Show values that differ (they may be secrets)' }).check()
  await expect(output).toHaveValue(/PORT: "3000" → "8080"/)
  await expectAccessible(page)
}
