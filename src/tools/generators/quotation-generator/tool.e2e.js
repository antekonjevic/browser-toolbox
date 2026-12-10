// Extra browser steps for the quotation generator (run by tests/e2e/tools.spec.js).
export default async function quotationGenerator({ page, expect, expectAccessible }) {
  await page.getByRole('button', { name: 'Try this example' }).click()
  const sheet = page.getByRole('region', { name: 'Quotation Q-0117' })
  await expect(sheet.getByRole('heading', { name: 'Quotation' })).toBeVisible()
  await expect(sheet.getByText('Prepared for')).toBeVisible()
  await expect(sheet.getByText('June 10, 2026')).toBeVisible()
  await expect(
    sheet.getByRole('row', { name: 'Oak worktop, per meter 3.5 $240.00 $840.00' }),
  ).toBeVisible()
  await expect(sheet.getByRole('row', { name: 'Discount (5%) -$110.00' })).toBeVisible()
  await expect(sheet.getByRole('row', { name: 'Sales tax (8.25%) $172.43' })).toBeVisible()
  await expect(sheet.getByRole('row', { name: 'Total $2,262.43' })).toBeVisible()
  await expectAccessible(page)

  // Without a discount there is no line for it.
  await page.getByRole('textbox', { name: 'Discount in %' }).fill('0')
  await expect(sheet.getByRole('row', { name: 'Total $2,381.50' })).toBeVisible()
  await expect(sheet.getByText(/Discount/)).toHaveCount(0)

  await page.getByRole('textbox', { name: 'Unit price, line 3' }).fill('six hundred')
  await expect(page.locator('[data-tool-error]')).toHaveText('Line 3: the price is not a number.')

  await expect(sheet).toHaveCount(0)
  await page.getByRole('textbox', { name: 'Unit price, line 3' }).fill('600')
  await expect(sheet.getByRole('row', { name: 'Total $2,381.50' })).toBeVisible()

  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('[data-print-root]').getByText('Prepared for')).toBeVisible()
  await expect(page.getByRole('heading', { level: 1 })).toBeHidden()
  await page.emulateMedia({ media: 'screen' })
}
