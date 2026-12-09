// Extra browser steps for the citation generator (run by tests/e2e/tools.spec.js).
export default async function citationGenerator({ page, expect, expectAccessible }) {
  await page.getByRole('button', { name: 'Try this example' }).click()
  const formatted = page.locator('[data-output="formatted"]')
  await expect(formatted).toHaveText('Austen, Jane. Pride and Prejudice. Penguin Classics, 2003.')
  await expect(formatted.locator('i')).toHaveText('Pride and Prejudice')
  await expectAccessible(page)

  // Copying keeps the italics for a word processor, and gives plain text to everything else.
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.getByRole('button', { name: 'Copy with formatting' }).click()
  await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible()
  const copied = await page.evaluate(async () => {
    const [item] = await navigator.clipboard.read()
    return {
      html: await (await item.getType('text/html')).text(),
      text: await (await item.getType('text/plain')).text(),
    }
  })
  expect(copied.html).toContain('<i>Pride and Prejudice</i>')
  expect(copied.text).toBe('Austen, Jane. Pride and Prejudice. Penguin Classics, 2003.')

  await page.getByRole('radiogroup', { name: 'Source' }).getByText('Web page').click()
  await expect(page.getByRole('textbox', { name: 'Website name' })).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'Publisher' })).toHaveCount(0)
}
