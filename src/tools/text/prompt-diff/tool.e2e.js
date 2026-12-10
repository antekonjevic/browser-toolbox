// Extra browser steps for the prompt diff (run by tests/e2e/tools.spec.js).
export default async function promptDiff({ page, expect, expectAccessible }) {
  const result = (id) => page.locator(`[data-output="${id}"]`)
  await page.getByRole('button', { name: 'Try this example' }).click()
  await expect(result('summary')).toHaveText('2 lines removed, 3 lines added, 4 lines unchanged.')
  await expect(result('words')).toHaveText('17 \u{2192} 28 (+11)')
  await expect(result('placeholders')).toHaveText(
    'Removed: {{tone}}. In both: {{product}}, {question}.',
  )
  const comparison = page.getByRole('region', { name: 'Comparison' })
  await expect(comparison.locator('[data-type="removed"]')).toHaveCount(2)
  await expect(comparison.locator('[data-type="added"]')).toHaveCount(3)
  await expectAccessible(page)

  const changed = page.getByRole('textbox', { name: 'Changed prompt', exact: true })
  await changed.fill(await page.getByRole('textbox', { name: 'Original prompt' }).inputValue())
  await expect(result('summary')).toHaveText('The two prompts are the same.')
  await expect(result('placeholders')).toHaveText(
    'Both prompts have the same placeholders: {{product}}, {{tone}}, {question}.',
  )
  await expect(comparison).toHaveCount(0)
}
