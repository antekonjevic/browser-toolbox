// Extra browser steps for the purchase order generator (run by tests/e2e/tools.spec.js).
export default async function purchaseOrderGenerator({ page, expect, expectAccessible }) {
  await page.getByRole('button', { name: 'Try this example' }).click()
  const sheet = page.getByRole('region', { name: 'Purchase order PO-2026-018' })
  await expect(sheet.getByRole('heading', { name: 'Purchase order' })).toBeVisible()
  for (const label of ['Buyer', 'Supplier', 'Ship to', 'Order number', 'Deliver by']) {
    await expect(sheet.getByText(label, { exact: true })).toBeVisible()
  }
  await expect(sheet.getByText('Industriestraße 5')).toBeVisible()
  await expect(sheet.getByRole('row', { name: 'Office chair 6 €189.90 €1,139.40' })).toBeVisible()
  await expect(sheet.getByRole('row', { name: 'Total €3,704.95' })).toBeVisible()
  await expectAccessible(page)

  // Delivered to the buyer's own address, the order has no "Ship to".
  await page.getByRole('textbox', { name: /^Ship to/ }).fill('')
  await expect(sheet.getByText('Ship to', { exact: true })).toHaveCount(0)

  // A long order runs onto a second page, and nothing of the site is printed with it.
  for (let line = 3; line <= 40; line++) {
    await page.getByRole('button', { name: 'Add a line' }).click()
    await page.getByRole('textbox', { name: `Description, line ${line}` }).fill(`Shelf ${line}`)
    await page.getByRole('textbox', { name: `Unit price, line ${line}` }).fill('10')
  }
  await expect(sheet.getByRole('row', { name: 'Total €4,157.15' })).toBeVisible()
  await page.emulateMedia({ media: 'print' })
  await expect(page.getByRole('heading', { level: 1 })).toBeHidden()
  const pdf = (await page.pdf({ preferCSSPageSize: true })).toString('latin1')
  expect(pdf.match(/\/Type\s*\/Page\b/g)).toHaveLength(2)
  await page.emulateMedia({ media: 'screen' })
}
