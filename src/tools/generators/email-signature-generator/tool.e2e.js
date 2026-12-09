// Extra browser steps for the email signature generator (run by tests/e2e/tools.spec.js).
export default async function emailSignature({ page, expect, expectAccessible }) {
  await page.getByRole('button', { name: 'Try this example' }).click()
  // The preview is a frame that runs no scripts, so it is looked at from outside.
  const preview = page.locator('iframe[title="Preview of the signature"]')
  await expect(preview).toHaveAttribute('sandbox', '')
  await expect(preview).toHaveAttribute('srcdoc', /href="mailto:ada@example\.com"/)
  await expectAccessible(page)

  // The frame draws what the form says: its picture changes with the accent color.
  const before = await preview.screenshot()
  await page.getByRole('textbox', { name: 'Accent color', exact: true }).fill('#c2255c')
  await expect(preview).toHaveAttribute('srcdoc', /border-left: 3px solid #c2255c/)
  await expect.poll(async () => (await preview.screenshot()).equals(before)).toBe(false)

  // An image address is used in the signature, but the preview shows a grey box in
  // its place: this page asks no other site for anything.
  await page
    .getByRole('textbox', { name: 'Photo or logo address' })
    .fill('https://example.com/a.png')
  await expect(preview).toHaveAttribute('srcdoc', /<img src="data:image\/svg\+xml,/)
  await expect(preview).not.toHaveAttribute('srcdoc', /example\.com\/a\.png/)
  await expect(page.getByRole('textbox', { name: 'HTML of the signature' })).toHaveValue(
    /<img src="https:\/\/example\.com\/a\.png"/,
  )

  // Copying gives a mail program the signature itself, and plain text to everything else.
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.getByRole('button', { name: 'Copy the signature' }).click()
  await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible()
  const copied = await page.evaluate(async () => {
    const [item] = await navigator.clipboard.read()
    return {
      html: await (await item.getType('text/html')).text(),
      text: await (await item.getType('text/plain')).text(),
    }
  })
  expect(copied.html).toContain('mailto:ada@example.com')
  expect(copied.text).toContain('Ada Lovelace\nHead of Engineering, Analytical Engines Ltd\n')
}
