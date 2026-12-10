// Browser steps for the weighted average calculator (run by tests/e2e/tools.spec.js).
export default async function weightedAverageCalculator({ page, expect, expectAccessible }) {
  const result = (id) => page.locator(`[data-output="${id}"]`)
  const cell = (name) => page.getByRole('textbox', { name, exact: true })
  const working = page.getByRole('textbox', { name: 'Working', exact: true })

  await expect(result('average')).toHaveText('79')
  await expect(result('weights')).toHaveText('100')
  await expect(page.locator('[data-row]')).toHaveCount(3)

  await cell('Weight, row 3').fill('140')
  await expect(result('average')).toHaveText('74.5')
  await expect(working).toHaveValue(/\n14900 \u{f7} 200 = 74\.5$/u)
  await expectAccessible(page)

  await page.getByRole('button', { name: 'Add a row' }).click()
  await cell('Value, row 4').fill('100')
  await expect(page.locator('[data-tool-error]')).toHaveText('Row 4 has a value but no weight.')
  await cell('Weight, row 4').fill('12,5')
  await expect(page.locator('[data-tool-error]')).toContainText(
    'A comma can only separate thousands',
  )
  await cell('Weight, row 4').fill('200')
  await expect(result('average')).toHaveText('87.25')

  await page.getByRole('button', { name: 'Remove row 4' }).click()
  await expect(result('average')).toHaveText('74.5')

  await page.getByRole('button', { name: 'Try this example' }).click()
  await expect(result('average')).toHaveText('79')
  await expect(page.locator('[data-row]')).toHaveCount(3)
}
