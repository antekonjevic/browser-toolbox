import { readFile } from 'node:fs/promises'

// Extra browser steps for the placeholder image generator (run by tests/e2e/tools.spec.js).
export default async function placeholderImage({ page, expect, expectAccessible }) {
  const image = page.locator('[data-output="image"]')
  await expect.poll(() => image.evaluate((img) => img.naturalWidth)).toBe(600)
  await expectAccessible(page)

  await page.getByRole('textbox', { name: 'Width in pixels' }).fill('320')
  await page.getByRole('textbox', { name: 'Height in pixels' }).fill('200')
  await page.getByRole('textbox', { name: 'Text', exact: true }).fill('Avatar')
  await expect(image).toHaveAttribute('alt', 'Placeholder image, 320 by 200 pixels: Avatar')
  await expect.poll(() => image.evaluate((img) => img.naturalWidth)).toBe(320)

  const size = async (button, name) => {
    const download = page.waitForEvent('download')
    await page.getByRole('button', { name: button }).click()
    const file = await download
    expect(file.suggestedFilename()).toBe(name)
    const bytes = await readFile(await file.path())
    return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)]
  }
  expect(await size('Download PNG', 'placeholder-320x200.png')).toEqual([320, 200])
  expect(await size('PNG at 2×', 'placeholder-320x200@2x.png')).toEqual([640, 400])
}
