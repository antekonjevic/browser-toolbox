import { readFile } from 'node:fs/promises'

// Extra browser steps for the favicon generator (run by tests/e2e/tools.spec.js).
export default async function emojiFavicon({ page, expect, expectAccessible }) {
  const image = page.locator('[data-output="image"]')
  await expect.poll(() => image.evaluate((img) => img.naturalWidth)).toBe(64)
  await expectAccessible(page)

  await page.getByRole('textbox', { name: 'Emoji' }).fill('🦊')
  await page.getByRole('switch', { name: 'Background behind the emoji' }).check({ force: true })
  await expect(page.getByRole('textbox', { name: 'Background', exact: true })).toBeVisible()
  await expect(image).toHaveAttribute('src', /circle|rect/)
  await expectAccessible(page)

  // The tag works as it is: a page that holds it shows the icon.
  const tag = await page.getByRole('textbox', { name: /Tag for the page's head/ }).inputValue()
  const address = /href="([^"]+)"/.exec(tag)[1]
  const loads = await page.evaluate(async (src) => {
    const icon = new Image()
    icon.src = src
    await icon.decode()
    return icon.naturalWidth
  }, address)
  expect(loads).toBe(64)

  const svg = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download SVG' }).click()
  expect((await svg).suggestedFilename()).toBe('favicon.svg')

  // The PNG for an iPhone home screen is 180 pixels square (bytes 16 to 23 of the file).
  const png = page.waitForEvent('download')
  await page.getByRole('button', { name: 'PNG 180 px' }).click()
  const file = await png
  expect(file.suggestedFilename()).toBe('favicon-180.png')
  const bytes = await readFile(await file.path())
  expect(bytes.subarray(1, 4).toString()).toBe('PNG')
  expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([180, 180])
}
