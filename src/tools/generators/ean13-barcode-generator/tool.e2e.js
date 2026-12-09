// Extra browser steps for the EAN-13 barcode generator (run by tests/e2e/tools.spec.js).
export default async function ean13Barcode({ page, expect, expectAccessible }) {
  const image = page.locator('[data-output="image"]')
  const digits = page.getByRole('textbox', { name: '12 or 13 digits' })
  await digits.fill('590123412345')
  await expect(page.locator('[data-output="number"]')).toHaveText('5901234123457')
  await expect(image).toHaveAttribute('alt', 'EAN-13 barcode for 5901234123457')
  // The browser draws the image: 95 modules and the quiet zones, at two pixels each.
  await expect.poll(() => image.evaluate((img) => img.naturalWidth)).toBe(234)
  await expectAccessible(page)

  const svg = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download SVG' }).click()
  expect((await svg).suggestedFilename()).toBe('ean13-5901234123457.svg')

  await digits.fill('5901234123458')
  await expect(page.getByText('The last digit should be 7, not 8')).toBeVisible()
  await expect(image).toHaveCount(0)
}
