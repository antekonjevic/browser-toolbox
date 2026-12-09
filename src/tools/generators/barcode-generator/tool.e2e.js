import { readFile } from 'node:fs/promises'

// Extra browser steps for the barcode generator (run by tests/e2e/tools.spec.js).
export default async function barcodeGenerator({ page, expect, expectAccessible }) {
  const image = page.locator('[data-output="image"]')
  await page.getByRole('textbox', { name: 'Text to encode' }).fill('ID-2026-000184')
  await expect(image).toHaveAttribute('alt', 'Barcode for ID-2026-000184')
  // The browser draws the image: 187 modules at two pixels each.
  await expect.poll(() => image.evaluate((img) => img.naturalWidth)).toBe(374)
  await expectAccessible(page)

  const svg = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download SVG' }).click()
  expect((await svg).suggestedFilename()).toBe('barcode.svg')

  const png = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download PNG' }).click()
  const file = await png
  expect(file.suggestedFilename()).toBe('barcode.png')
  // A PNG says its size in bytes 16 to 23: twice the SVG's own.
  const bytes = await readFile(await file.path())
  expect(bytes.subarray(1, 4).toString()).toBe('PNG')
  expect(bytes.readUInt32BE(16)).toBe(748)
  expect(bytes.readUInt32BE(20)).toBe(304)

  await page.getByText('Code 39', { exact: true }).click()
  await expect(image).toHaveAttribute('alt', 'Barcode for ID-2026-000184')
  await page.getByRole('textbox', { name: 'Text to encode' }).fill('under_score')
  await expect(page.getByText('“_” is not one of them')).toBeVisible()
}
