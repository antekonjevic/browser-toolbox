// Browser steps for the Markdown table generator (run by tests/e2e/tools.spec.js).
export default async function markdownTableGenerator({ page, expect, expectAccessible }) {
  const table = page.getByLabel('Markdown table', { exact: true })
  await expect(table).toHaveValue('')
  await page.getByLabel('Header of column 1').fill('Name')
  await page.getByLabel('Header of column 2').fill('Age')
  await page.getByLabel('Row 1, column 1').fill('Ada')
  await page.getByLabel('Row 1, column 2').fill('36')
  await page.getByLabel('Alignment of column 2').selectOption('right')
  await page.getByRole('button', { name: 'Remove the last column' }).click()
  await page.getByRole('button', { name: 'Remove the last row' }).click()
  await expect(table).toHaveValue('| Name | Age |\n| ---- | --: |\n| Ada  |  36 |')
  await expectAccessible(page)

  await page.getByRole('button', { name: 'Try this example' }).click()
  await expect(table).toHaveValue(/\| Word counter \| Text \| {6}Yes {6}\|/)
  // A grid of many columns scrolls in its own box: the page is never wider than the screen.
  for (let i = 0; i < 6; i++) await page.getByRole('button', { name: 'Add a column' }).click()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  )
}
