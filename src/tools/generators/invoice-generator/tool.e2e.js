// Extra browser steps for the invoice generator (run by tests/e2e/tools.spec.js).
export default async function invoiceGenerator({ page, expect, expectAccessible }) {
  const box = (name) => page.getByRole('textbox', { name })
  const pages = async () =>
    (await page.pdf({ preferCSSPageSize: true })).toString('latin1').match(/\/Type\s*\/Page\b/g)
      .length

  // The form waits for the two parties; then the document follows what is typed.
  await expect(page.getByRole('region', { name: /^Invoice/ })).toHaveCount(0)
  await box(/^From/).fill('Northwind Studio\n12 Harbour Street')
  await box(/^Bill to/).fill('Acme Ltd')
  const sheet = page.getByRole('region', { name: 'Invoice', exact: true })
  await expect(sheet.getByRole('row', { name: 'Amount due $0.00' })).toBeVisible()

  await box('Description, line 1').fill('Design')
  await box('Quantity, line 1').fill('2.5')
  await box('Unit price, line 1').fill('40')
  await page.getByRole('button', { name: 'Add a line' }).click()
  await box('Description, line 2').fill('Print run')
  await box('Unit price, line 2').fill('9.99')
  await expect(sheet.getByRole('row', { name: 'Design 2.5 $40.00 $100.00' })).toBeVisible()
  await expect(sheet.getByRole('row', { name: 'Amount due $109.99' })).toBeVisible()

  await page.getByRole('combobox', { name: 'Currency' }).selectOption('EUR')
  await box('Tax in %').fill('25')
  await box('Name of the tax').fill('VAT')
  await expect(sheet.getByRole('row', { name: 'VAT (25%) €27.50' })).toBeVisible()
  await expect(sheet.getByRole('row', { name: 'Amount due €137.49' })).toBeVisible()
  await page.getByLabel('Invoice date').fill('2026-03-31')
  await expect(sheet.getByText('March 31, 2026')).toBeVisible()
  await expectAccessible(page)

  await page.getByRole('button', { name: 'Remove line 1' }).click()
  await expect(box('Description, line 1')).toHaveValue('Print run')
  await expect(sheet.getByRole('row', { name: 'Amount due €12.49' })).toBeVisible()

  // On paper there is the invoice and nothing else, on one page.
  await page.getByRole('button', { name: 'Try this example' }).click()
  const example = page.getByRole('region', { name: 'Invoice INV-0042' })
  await expect(example.getByRole('row', { name: 'Amount due £2,368.80' })).toBeVisible()
  await page.emulateMedia({ media: 'print' })
  const printed = page.locator('[data-print-root]')
  await expect(printed.getByRole('heading', { name: 'Invoice' })).toBeVisible()
  await expect(printed.getByText('Bristol BS1 4RW')).toBeVisible()
  await expect(page.getByRole('heading', { level: 1 })).toBeHidden()
  await expect(box(/^From/)).toBeHidden()
  expect(await pages()).toBe(1)
  await page.emulateMedia({ media: 'screen' })

  // Nothing is kept: after a reload the form is empty again.
  await page.reload()
  await expect(box(/^From/)).toHaveValue('')
  await expect(page.getByRole('region', { name: /^Invoice/ })).toHaveCount(0)
}
