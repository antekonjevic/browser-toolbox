// Browser steps for the unit price calculator (run by tests/e2e/tools.spec.js).
export default async function unitPriceCalculator({ page, expect, expectAccessible }) {
  const result = (id) => page.locator(`[data-output="${id}"]`)
  const cell = (name) => page.getByRole('textbox', { name, exact: true })
  const ranking = page.getByRole('textbox', {
    name: 'From the cheapest to the dearest',
    exact: true,
  })

  await expect(result('best')).toHaveText('Large pack')
  await expect(result('price')).toHaveText('0.82')
  await expect(page.locator('[data-row]')).toHaveCount(2)

  await cell('Price, row 1').fill('1.90')
  await expect(result('best')).toHaveText('Small pack')
  await expect(ranking).toHaveValue(/^1\. Small pack: 0\.76 for 100 units, the cheapest\n/)
  await expectAccessible(page)

  await page.getByRole('button', { name: 'Add a row' }).click()
  await cell('Name (optional), row 3').fill('Family pack')
  await expect(page.locator('[data-tool-error]')).toHaveText('Row 3 has no price.')
  await cell('Price, row 3').fill('6,5')
  await expect(page.locator('[data-tool-error]')).toContainText(
    'A comma can only separate thousands',
  )
  await cell('Price, row 3').fill('6.50')
  await cell('Amount, row 3').fill('1,000')
  await expect(result('best')).toHaveText('Family pack')
  await expect(result('count')).toHaveText('3')

  await page.getByRole('button', { name: 'Remove row 3' }).click()
  await expect(result('best')).toHaveText('Small pack')

  await page.getByRole('button', { name: 'Try this example' }).click()
  await expect(result('best')).toHaveText('Large pack')
  await expect(page.locator('[data-row]')).toHaveCount(2)
}
