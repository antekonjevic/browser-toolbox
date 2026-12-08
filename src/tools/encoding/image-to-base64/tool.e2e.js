// Extra browser steps for Image to Base64 (run by tests/e2e/tools.spec.js).

// A 3 × 2 orange PNG.
const PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAMAAAACCAIAAAASFvFNAAAAEElEQVR42mN4EckDQQxwFgBTSAfP83pkoQAAAABJRU5ErkJggg=='

export default async function imageToBase64({ page, expect, expectAccessible }) {
  await page.locator('input[type="file"]').setInputFiles({
    name: 'dot.png',
    mimeType: 'image/png',
    buffer: Buffer.from(PNG_BASE64, 'base64'),
  })
  const output = page.getByRole('textbox', { name: 'Output', exact: true })
  await expect(output).toHaveValue(`data:image/png;base64,${PNG_BASE64}`)
  // The browser decodes the preview, which gives the size in pixels.
  await expect(page.locator('[data-output="info"]')).toContainText('3 × 2 pixels')
  await expectAccessible(page)

  await page.getByRole('combobox', { name: 'Output format' }).selectOption('css')
  await expect(output).toHaveValue(`background-image: url("data:image/png;base64,${PNG_BASE64}");`)

  await page.locator('input[type="file"]').setInputFiles({
    name: 'notes.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('hello'),
  })
  await expect(page.locator('[data-tool-error]')).toHaveText(/not an image/)
}
