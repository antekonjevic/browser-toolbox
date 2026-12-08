// Extra browser steps for the JSONPath tester (run by tests/e2e/tools.spec.js).
export default async function jsonpathTester({ page, expect, expectAccessible }) {
  await page.getByRole('button', { name: 'Try this example' }).click()
  await expect(page.locator('[data-output="count"]')).toHaveText('2 matches.')
  await expectAccessible(page)

  const query = page.getByRole('textbox', { name: 'JSONPath query', exact: true })
  await query.fill('$..price')
  await expect(page.getByRole('textbox', { name: 'Values', exact: true })).toHaveValue(
    '[\n  8.95,\n  12.99,\n  8.99,\n  19.95\n]',
  )
  await query.fill('$..book[?match(@.author, "H.*")].title')
  await expect(page.getByRole('textbox', { name: 'Paths', exact: true })).toHaveValue(
    "$['store']['book'][2]['title']",
  )
  await query.fill('$..[')
  await expect(page.locator('[data-tool-error]')).toHaveText(/^JSONPath /)
}
