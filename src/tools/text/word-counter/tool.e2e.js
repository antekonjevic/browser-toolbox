// Extra browser steps for the word counter (run by tests/e2e/tools.spec.js).
export default async function wordCounter({ page, expect, expectAccessible }) {
  const stat = (id) => page.locator(`[data-output="${id}"]`)
  await expect(stat('words')).toHaveText('0')

  await page
    .getByRole('textbox', { name: 'Text', exact: true })
    .fill('Hello, world! How are you?\nFine. 👍🏽')
  await expect(stat('words')).toHaveText('6')
  await expect(stat('characters')).toHaveText('34')
  await expect(stat('sentences')).toHaveText('3')
  await expect(stat('lines')).toHaveText('2')
  await expect(stat('readingMinutes')).toHaveText('1 minute')
  await expectAccessible(page)

  // A line break at the end does not start a new line.
  await page.getByRole('textbox', { name: 'Text', exact: true }).fill('One\nTwo\n')
  await expect(stat('lines')).toHaveText('2')
}
