import { readFile } from 'node:fs/promises'

// Extra browser steps for the word cloud generator (run by tests/e2e/tools.spec.js).
export default async function wordCloud({ page, expect, expectAccessible }) {
  const image = page.locator('[data-output="image"]')
  const summary = page.locator('[data-output="summary"]')
  await page.getByRole('button', { name: 'Try this example' }).click()
  await expect(summary).toHaveText('22 words drawn')
  await expect.poll(() => image.evaluate((img) => img.naturalWidth)).toBeGreaterThan(300)
  await expect(image).toHaveAttribute(
    'alt',
    'Word cloud. The most used words: one, choose, go, moon, decade',
  )
  await expectAccessible(page)

  const first = await image.getAttribute('src')
  await page.getByRole('button', { name: 'Arrange again' }).click()
  await expect(image).not.toHaveAttribute('src', first)
  await expect(summary).toHaveText('22 words drawn')

  // The PNG has the size of the drawing.
  const width = await image.evaluate((img) => img.naturalWidth)
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download PNG' }).click()
  const file = await download
  expect(file.suggestedFilename()).toBe('word-cloud.png')
  const bytes = await readFile(await file.path())
  expect(bytes.readUInt32BE(16)).toBe(width)
}
