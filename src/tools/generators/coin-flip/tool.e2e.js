// Extra browser steps for the coin flip (run by tests/e2e/tools.spec.js).
export default async function coinFlip({ page, expect, expectAccessible }) {
  const result = page.locator('[data-output="result"]')
  await expect(result).toHaveText(/^(Heads|Tails)$/)
  await expectAccessible(page)

  await page.getByRole('textbox', { name: 'Number of coins', exact: true }).fill('50')
  await expect(result).toHaveText(/^\d+ heads, \d+ tails$/)
  const sequence = page.locator('[data-output="sequence"]')
  const first = await sequence.textContent()
  expect(first.split(' ')).toHaveLength(50)
  await page.getByRole('button', { name: 'Flip again' }).click()
  await expect(sequence).not.toHaveText(first)
  await expectAccessible(page)
}
