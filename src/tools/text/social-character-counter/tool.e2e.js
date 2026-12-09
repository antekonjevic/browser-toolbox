// Extra browser steps for the social media character counter (run by tests/e2e/tools.spec.js).
export default async function socialCharacterCounter({ page, expect, expectAccessible }) {
  const cell = (id, name) => page.locator(`[data-output="${id}"] [data-cell="${name}"]`)
  await expect(cell('x-post', 'left')).toHaveText('280')

  await page.getByRole('button', { name: 'Try this example' }).click()
  await expect(cell('x-post', 'used')).toHaveText('89')
  await expect(cell('x-post', 'left')).toHaveText('191')
  await expect(cell('mastodon-post', 'used')).toHaveText('88')
  await expect(cell('tiktok-bio', 'left')).toHaveText('33 over')
  await expectAccessible(page)

  await page.getByRole('textbox', { name: 'Your post', exact: true }).fill('👍'.repeat(150))
  await expect(cell('x-post', 'left')).toHaveText('20 over')
  await expect(cell('bluesky-post', 'left')).toHaveText('150')
}
