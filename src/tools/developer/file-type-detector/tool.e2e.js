// Browser steps for the file type detector (run by tests/e2e/tools.spec.js).

// A 3 × 2 orange PNG.
const PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAMAAAACCAIAAAASFvFNAAAAEElEQVR42mN4EckDQQxwFgBTSAfP83pkoQAAAABJRU5ErkJggg=='

export default async function fileTypeDetector({ page, expect, expectAccessible }) {
  const shown = (id) => page.locator(`[data-output="${id}"]`)
  const choose = (name, buffer) =>
    page.locator('input[type="file"]').setInputFiles({ name, mimeType: '', buffer })

  await choose('holiday.jpg', Buffer.from(PNG_BASE64, 'base64'))
  await expect(shown('name')).toHaveText('holiday.jpg')
  await expect(shown('type')).toHaveText('PNG image')
  await expect(shown('mime')).toHaveText('image/png')
  await expect(shown('extensions')).toHaveText('.png')
  await expect(shown('size')).toHaveText('73 bytes')
  await expect(shown('start')).toHaveText('89 50 4E 47 0D 0A 1A 0A 00 00 00 0D 49 48 44 52')
  await expect(shown('notes')).toContainText('The name says .jpg, but the bytes say “PNG image”')
  await expectAccessible(page)

  await choose('notes.txt', Buffer.from('{"a": [1, 2, 3]}'))
  await expect(shown('type')).toHaveText('JSON data')
  await expect(shown('notes')).toContainText(
    'The name says .txt; the text inside reads as “JSON data”',
  )

  await choose('blob', Buffer.from([0x93, 0x12, 0xfe, 0x00, 0x01]))
  await expect(shown('type')).toHaveText('Unknown')
  await expect(shown('mime')).toHaveText('—')
}
