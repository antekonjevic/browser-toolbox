// Browser steps for the data URI generator (run by tests/e2e/tools.spec.js).
export default async function dataUriGenerator({ page, expect, expectAccessible }) {
  const output = page.getByRole('textbox', { name: 'Data URI', exact: true })
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"><path d="M0 0h8v8z"/></svg>'

  await page.locator('input[type="file"]').setInputFiles({
    name: 'corner.svg',
    mimeType: 'image/svg+xml',
    buffer: Buffer.from(svg),
  })
  await expect(output).toHaveValue(
    `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`,
  )
  await expect(page.getByRole('textbox', { name: 'MIME type', exact: true })).toHaveValue(
    'image/svg+xml',
  )
  await expect(page.locator('[data-output="info"]')).toContainText('corner.svg')
  await expectAccessible(page)

  const text = page
    .getByRole('radiogroup', { name: 'Written as' })
    .getByRole('radio', { name: 'Percent-encoded text', exact: true })
  await page.locator(`label[for="${await text.getAttribute('id')}"]`).click()
  await expect(output).toHaveValue(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`)

  await page.locator('input[type="file"]').setInputFiles({
    name: 'bytes.bin',
    mimeType: '',
    buffer: Buffer.from([0xff, 0xfe, 0x00]),
  })
  await expect(page.locator('[data-tool-error]')).toHaveText(/not text/)
}
