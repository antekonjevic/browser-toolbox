// Extra browser steps for the SVG viewer (run by tests/e2e/tools.spec.js).
export default async function svgViewer({ page, expect, expectAccessible }) {
  const code = page.getByRole('textbox', { name: 'SVG code' })
  const image = page.locator('img[data-output="image"]')
  const stat = (id) => page.locator(`[data-output="${id}"]`)
  const drawn = () => image.evaluate((img) => [img.naturalWidth, img.naturalHeight])

  await page.getByRole('button', { name: 'Try this example' }).click()
  await expect(stat('size')).toHaveText('48 × 48')
  await expect(stat('viewBox')).toHaveText('0 0 24 24')
  await expect(stat('elements')).toHaveText('3')
  await expect(stat('notes')).toHaveText('None.')
  await expect.poll(drawn).toEqual([48, 48])
  await expectAccessible(page)

  // Code from a web page has no xmlns; the viewer adds it, or nothing would show.
  await code.fill('<svg viewBox="0 0 30 10"><rect width="30" height="10" fill="red"/></svg>')
  await expect(stat('notes')).toContainText('The xmlns attribute was missing')
  await expect(stat('size')).toHaveText('Not set')
  await expect.poll(async () => (await drawn())[0] / (await drawn())[1]).toBe(3)

  // A script in the image does not run, and the page says so.
  await code.fill(
    '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><script>document.title = "ran"</script><circle r="9" cx="10" cy="10"/></svg>',
  )
  await expect(stat('notes')).toContainText('It has a script or an event handler.')
  await expect.poll(drawn).toEqual([20, 20])
  expect(await page.title()).not.toBe('ran')

  // The image is saved at the size it has, and at twice that.
  const saved = async (name) => {
    const download = page.waitForEvent('download')
    await page.getByRole('button', { name, exact: true }).click()
    return (await download).suggestedFilename()
  }
  expect(await saved('Download PNG')).toBe('image.png')
  expect(await saved('PNG at 2×')).toBe('image@2x.png')
  expect(await saved('Download SVG')).toBe('image.svg')

  // Code that is not well-formed cannot be drawn.
  await code.fill('<svg xmlns="http://www.w3.org/2000/svg"><g></svg>')
  await expect(page.locator('[data-output="broken"]')).toContainText('cannot draw this code')
  await expect(page.getByRole('button', { name: 'Download PNG' })).toBeDisabled()

  // A file is read in the browser, and the dark background is one click away.
  await page.locator('input[type="file"]').setInputFiles({
    name: 'dot.svg',
    mimeType: 'image/svg+xml',
    buffer: Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="12" height="8"><circle r="4" cx="6" cy="4" fill="#fff"/></svg>',
    ),
  })
  await expect(code).toHaveValue(
    /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="12" height="8">/,
  )
  await expect.poll(drawn).toEqual([12, 8])
  await page.locator('[data-tool-area] label', { hasText: /^Dark$/ }).click()
  await expect(image.locator('xpath=..')).toHaveCSS('background-color', 'rgb(33, 37, 41)')
  await expectAccessible(page)
}
