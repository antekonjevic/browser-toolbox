// Extra browser steps for the color blindness simulator (run by tests/e2e/tools.spec.js).

// A picture of two pixels: red, then green.
const RED_AND_GREEN =
  'iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAIAAAB7QOjdAAAAD0lEQVR4nGP4z8DA8J8BAAf/Af8Bf4mnAAAAAElFTkSuQmCC'

export default async function colorBlindness({ page, expect, expectAccessible }) {
  await page.getByRole('button', { name: 'Try this example' }).click()
  await expect(page.locator('[data-output="alike"]')).toContainText(
    'Deuteranopia: Red and Green, Blue and Purple.',
  )
  const rows = page.locator('table[data-output="colors"] tbody tr')
  await expect(rows).toHaveCount(5)
  await expect(rows.first()).toHaveText(/Red#e03131#685e2f#938429#f70034#767676/)
  await expect(page.getByRole('textbox', { name: 'As a table (tab-separated)' })).toHaveValue(
    /^Color\tNormal\tProtanopia\tDeuteranopia\tTritanopia\tAchromatopsia\nRed\t#e03131\t#685e2f/,
  )

  // A picture is redrawn pixel by pixel, and by the same math as the colors.
  const choose = (name, mimeType, buffer) =>
    page.locator('input[type="file"]').setInputFiles({ name, mimeType, buffer })
  await choose('two.png', 'image/png', Buffer.from(RED_AND_GREEN, 'base64'))
  const picture = page.locator('canvas[data-output="picture"]')
  const pixels = () =>
    picture.evaluate((canvas) => [...canvas.getContext('2d').getImageData(0, 0, 2, 1).data])
  await expect(picture).toHaveAttribute('aria-label', 'The picture as seen with deuteranopia')
  await expect.poll(pixels).toEqual([163, 144, 0, 255, 239, 214, 58, 255])
  const vision = page.getByRole('combobox', { name: 'Show the picture with' })
  await vision.selectOption('protanopia')
  await expect.poll(pixels).toEqual([109, 95, 0, 255, 255, 229, 0, 255])
  await vision.selectOption('normal')
  await expect.poll(pixels).toEqual([255, 0, 0, 255, 0, 255, 0, 255])
  await expectAccessible(page)

  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download PNG' }).click()
  expect((await download).suggestedFilename()).toBe('two-normal.png')

  // A file that is no picture is refused, and the last picture goes.
  await choose('notes.txt', 'text/plain', Buffer.from('hello'))
  await expect(page.getByText('This file is not a picture the browser can show.')).toBeVisible()
  await expect(picture).toHaveCount(0)
}
