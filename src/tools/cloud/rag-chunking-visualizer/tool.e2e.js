// Extra browser steps for the chunking visualizer (run by tests/e2e/tools.spec.js).
export default async function chunkingVisualizer({ page, expect, expectAccessible }) {
  const result = (id) => page.locator(`[data-output="${id}"]`)
  const chunks = page.getByRole('region', { name: 'The text, chunk by chunk' })
  await page.getByRole('button', { name: 'Try this example' }).click()
  await expect(result('count')).toHaveText('4')
  await expect(result('repeated')).toHaveText('33.7%')
  await expect(chunks.locator('[data-start]')).toHaveText(['1', '2', '3', '4'])
  await expect(chunks.locator('[data-chunks="1 2"]')).toHaveText(
    'A long document is cut into pieces small enough to search.',
  )
  // What two chunks share is painted apart from both, and underlined.
  const paint = (name) =>
    chunks.locator(`[data-chunks="${name}"]`).evaluate((part) => {
      const style = getComputedStyle(part)
      return [style.backgroundColor, style.textDecorationLine]
    })
  const [one, shared, two] = [await paint('1'), await paint('1 2'), await paint('2')]
  expect(new Set([one[0], shared[0], two[0]]).size).toBe(3)
  expect(shared[1]).toBe('underline')
  expect(one[1]).toBe('none')
  await expectAccessible(page)

  await page.getByRole('combobox', { name: 'Cut' }).selectOption('fixed')
  await page.getByRole('textbox', { name: 'Chunk size' }).fill('50')
  await page.getByRole('textbox', { name: 'Overlap' }).fill('10')
  await expect(result('count')).toHaveText('8')
  await expect(result('largest')).toHaveText('50')
  await expect(page.getByRole('textbox', { name: 'Chunks as JSON' })).toHaveValue(
    /^\[\n {2}"Retrieval starts with chunks\. A long document is c",/,
  )
}
