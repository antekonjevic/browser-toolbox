// Extra browser steps for the Markdown preview (run by tests/e2e/tools.spec.js).
export default async function markdownPreview({ page, expect, expectAccessible }) {
  await page.getByRole('button', { name: 'Try this example' }).click()
  const preview = page.getByRole('region', { name: 'Preview' })
  await expect(preview.getByRole('heading', { name: 'Release notes', level: 1 })).toBeVisible()
  await expect(preview.getByRole('cell', { name: 'Mobile' })).toBeVisible()
  await expectAccessible(page)

  // Scripts in the text never run, and pictures from other sites are never requested.
  let dialogs = 0
  page.on('dialog', async (dialog) => {
    dialogs++
    await dialog.dismiss()
  })
  await page
    .getByRole('textbox', { name: 'Markdown', exact: true })
    .fill(
      '<img src=x onerror="alert(1)">\n\n<svg onload="alert(2)"></svg>\n\n![A cat](https://example.com/cat.png)',
    )
  await expect(preview).toContainText('[Image: A cat, not loaded: it is on another site]')
  await page.waitForTimeout(200)
  expect(dialogs).toBe(0)
  await expect(preview.locator('img')).toHaveCount(0)
}
