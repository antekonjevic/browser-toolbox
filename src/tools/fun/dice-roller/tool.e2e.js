// Extra browser steps for the dice roller (run by tests/e2e/tools.spec.js).
export default async function diceRoller({ page, expect, expectAccessible }) {
  const dice = page.locator('[data-output="dice"] > *')
  const total = page.locator('[data-output="total"]')
  await expect(dice).toHaveCount(2)
  await expect(total).toHaveText(/^([2-9]|1[0-2])$/)

  await page.getByRole('textbox', { name: 'Number of dice', exact: true }).fill('30')
  await page.getByRole('combobox', { name: 'Sides' }).selectOption('20')
  await page.getByRole('textbox', { name: 'Add to the total', exact: true }).fill('5')
  await expect(dice).toHaveCount(30)
  await expect(page.getByText('Total of 30d20+5')).toBeVisible()
  const first = await dice.allTextContents()
  await page.getByRole('button', { name: 'Roll again' }).click()
  await expect.poll(() => dice.allTextContents()).not.toEqual(first)
  const rolls = (await dice.allTextContents()).map(Number)
  expect(rolls.every((roll) => roll >= 1 && roll <= 20)).toBe(true)
  await expect(total).toHaveText(String(rolls.reduce((sum, roll) => sum + roll, 5)))
  await expectAccessible(page)
}
