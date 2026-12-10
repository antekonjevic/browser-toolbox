// Extra browser steps for the QR code reader (run by tests/e2e/tools.spec.js).

// "https://example.com/" as a QR code: a PNG of 99 by 99 pixels.
const WEB_ADDRESS =
  'iVBORw0KGgoAAAANSUhEUgAAAGMAAABjCAYAAACPO76VAAAAAklEQVR4AewaftIAAAMWSURBVO3BQY7cOBAAwUxC//9yri91EyB0j+zhAoywPzi2sDi2sTi2sTi2sTi2sTi2sTi2sTi2sTi2sTi2sTi2sTi2cfEhlbdVDJVRcUflTsVQeVIxVN5W8YnFsY3FsY2LH6j4lsqdiqHypOJOxR2VJxXfUvnW4tjG4tjGxUtUnlR8q+ITKqPiWypPKt6wOLaxOLZxsRmVOyqjYqg8Ufk/WBzbWBzbuNhYxR2VUXFH5f9mcWxjcWzj4iUVb1MZFaPijsqoeEPFv7I4trE4tnHxAyp/U8VQGRVDZVQMlVExVEbFHZXfsDi2sTi2cfGhin9FZVS8oeJOxW9bHNtYHNu4+JDKqHiiMiqGyrdURsUTlVExVL5VcUdlVHxicWxjcWzj4i9QGRVDZVTcUfkNFXdUnqiMim8tjm0sjm1c/BKVUfEtlTeo3KkYKkNlVLxhcWxjcWzj4iUqo+JJxVAZFXdU7lTcUflExVC5UzFUhsqo+Nbi2Mbi2MbFD6g8URkVQ2VUDJVRMSqeqNypeKLyROWJyqj4xOLYxuLYhv3BB1TuVLxB5UnFUBkVQ+VJxROVUXFHZVR8a3FsY3Fsw/7gL1IZFUPlTsVQGRVD5W0VQ+UTFW9YHNtYHNu4eInKqHhSMVTuVAyVOxVDZVQMlVHxrYqhMlRGxbcWxzYWxzYuPqTyRGVU3FEZFUPlScVQ+YTKt1TuVLxhcWxjcWzD/mAjKqPiEyp3KobKqHiiMir+psWxjcWxjYsPqbyt4onKqLhT8S2VUfEbFsc2Fsc2Ln6g4lsqdyqGyqi4ozIqhsqoeFLxROVJxbcWxzYWxzYuXqLypOKJyh2VOxVD5RMqb1MZFZ9YHNtYHNu42EzFHZVRMVRGxZOKofKk4o7K2xbHNhbHNi42pnJH5Y7KGyruqIyKoTIqvrU4trE4tnHxkoq3VdxRGRVDZVR8QmWoPFF52+LYxuLYxsUPqLxN5UnFUHmiMiqGyp2KJyp3VEbFJxbHNhbHNuwPji0sjm0sjm0sjm0sjm0sjm0sjm0sjm0sjm0sjm0sjm0sjm38B9ksawRm44oGAAAAAElFTkSuQmCC'

// A 3 × 2 orange PNG: a picture with no code in it.
const NO_CODE =
  'iVBORw0KGgoAAAANSUhEUgAAAAMAAAACCAIAAAASFvFNAAAAEElEQVR42mN4EckDQQxwFgBTSAfP83pkoQAAAABJRU5ErkJggg=='

export default async function qrCodeReader({ page, expect, expectAccessible }) {
  const choose = (name, mimeType, buffer) =>
    page.locator('input[type="file"]').setInputFiles({ name, mimeType, buffer })
  const output = page.getByRole('textbox', { name: 'Content of the QR code' })

  await choose('code.png', 'image/png', Buffer.from(WEB_ADDRESS, 'base64'))
  await expect(output).toHaveValue('https://example.com/')
  await expect(page.locator('[data-output="info"]')).toContainText('Web address')
  await expectAccessible(page)

  await choose('dot.png', 'image/png', Buffer.from(NO_CODE, 'base64'))
  await expect(page.locator('[data-tool-error]')).toHaveText(/No QR code was found/)
  await expect(output).toHaveCount(0)

  await choose('notes.txt', 'text/plain', Buffer.from('hello'))
  await expect(page.locator('[data-tool-error]')).toHaveText(/could not be read as an image/)

  // A picture pasted from the clipboard, such as a screenshot, is read the same way.
  await page.evaluate(async (base64) => {
    const bytes = Uint8Array.from(atob(base64), (character) => character.charCodeAt(0))
    const data = new DataTransfer()
    data.items.add(new File([bytes], 'image.png', { type: 'image/png' }))
    document.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true }))
  }, WEB_ADDRESS)
  await expect(output).toHaveValue('https://example.com/')
  await expect(page.locator('[data-tool-error]')).toHaveCount(0)
}
