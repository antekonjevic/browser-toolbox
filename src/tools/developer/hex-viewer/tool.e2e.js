// Browser steps for the hex viewer (run by tests/e2e/tools.spec.js).
export default async function hexViewer({ page, expect, expectAccessible }) {
  const dump = page.getByRole('textbox', { name: 'Hex dump', exact: true })
  const range = page.locator('[data-output="range"]')
  const choose = (name, buffer) =>
    page.locator('input[type="file"]').setInputFiles({ name, mimeType: '', buffer })

  await choose('hello.txt', Buffer.from('Hello, world! This is a hex dump.\n'))
  await expect(dump).toHaveValue(
    [
      '00000000  48 65 6c 6c 6f 2c 20 77  6f 72 6c 64 21 20 54 68  |Hello, world! Th|',
      '00000010  69 73 20 69 73 20 61 20  68 65 78 20 64 75 6d 70  |is is a hex dump|',
      '00000020  2e 0a                                             |..|',
    ].join('\n'),
  )
  await expect(range).toHaveText('Bytes 0 to 33 of 34')
  await expect(page.getByRole('button', { name: 'Next page' })).toHaveCount(0)
  await expectAccessible(page)

  const bytes = Buffer.alloc(10_000, 0x41)
  bytes[9999] = 0x5a
  await choose('large.bin', bytes)
  await expect(range).toHaveText('Bytes 0 to 4,095 of 10,000 (page 1 of 3)')
  await page.getByRole('button', { name: 'Next page' }).click()
  await expect(range).toHaveText('Bytes 4,096 to 8,191 of 10,000 (page 2 of 3)')
  await page.getByRole('textbox', { name: 'Go to offset', exact: true }).fill('0x270f')
  await page.getByRole('button', { name: 'Go', exact: true }).click()
  await expect(range).toHaveText('Bytes 8,192 to 9,999 of 10,000 (page 3 of 3)')
  await expect(dump).toHaveValue(/\|AAAAAAAAAAAAAAAZ\|$/)
  await expectAccessible(page)

  await page.getByRole('textbox', { name: 'Go to offset', exact: true }).fill('10000')
  await page.getByRole('button', { name: 'Go', exact: true }).click()
  await expect(page.locator('[data-tool-error]')).toHaveText(/its last offset is 9,999/)
}
