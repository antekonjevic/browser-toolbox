// Extra browser steps for the UPC-A barcode generator (run by tests/e2e/tools.spec.js).
export default async function upcBarcode({ page, expect, expectAccessible }) {
  const image = page.locator('[data-output="image"]')
  const digits = page.getByRole('textbox', { name: '11 or 12 digits' })
  await digits.fill('03600029145')
  await expect(page.locator('[data-output="number"]')).toHaveText('036000291452')
  await expect(image).toHaveAttribute('alt', 'UPC-A barcode for 036000291452')
  // The browser draws the image: 95 modules and the quiet zones, at two pixels each.
  await expect.poll(() => image.evaluate((img) => img.naturalWidth)).toBe(234)
  await expectAccessible(page)

  const svg = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download SVG' }).click()
  expect((await svg).suggestedFilename()).toBe('upc-036000291452.svg')

  await digits.fill('036000291453')
  await expect(page.getByText('The last digit should be 2, not 3')).toBeVisible()
  await expect(image).toHaveCount(0)
}
