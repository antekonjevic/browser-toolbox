// Extra browser steps for the JSON diff (run by tests/e2e/tools.spec.js).
export default async function jsonDiff({ page, expect, expectAccessible }) {
  await page.getByRole('button', { name: 'Try this example' }).click()
  await expect(page.locator('[data-output="summary"]')).toHaveText(
    '4 differences: 2 added, 1 removed, 1 changed.',
  )
  await expect(page.locator('[data-output="changes"] li').first()).toContainText(
    '$.name: "Ada" → "Ada Lovelace"',
  )
  await expectAccessible(page)

  await page.getByText('JSON Patch', { exact: true }).click()
  await expect(page.getByRole('textbox', { name: 'JSON Patch (RFC 6902)' })).toHaveValue(
    /"op": "remove",\n {4}"path": "\/age"/,
  )

  await page.getByRole('button', { name: 'Swap' }).click()
  await page.getByText('Changes', { exact: true }).click()
  await expect(page.locator('[data-output="changes"] li').first()).toContainText(
    '$.name: "Ada Lovelace" → "Ada"',
  )
}
