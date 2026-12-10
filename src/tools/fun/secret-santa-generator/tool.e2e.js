// Browser steps for the Secret Santa generator (run by tests/e2e/tools.spec.js).
export default async function secretSantaGenerator({ page, expect, expectAccessible }) {
  const names = ['Alice', 'Bob', 'Carol', 'Dave', 'Erin', 'Frank']
  const rows = page.getByRole('list', { name: 'Draw' }).getByRole('listitem')
  const shown = page.locator('[data-receiver]')
  const button = (name) => page.getByRole('button', { name, exact: true })
  const whole = page.getByRole('switch', { name: 'Show the whole list (for the organizer)' })

  await expect(rows).toHaveCount(0)
  await page
    .getByRole('textbox', { name: 'Names (one per line)', exact: true })
    .fill(names.join('\n'))
  await page
    .getByRole('textbox', { name: 'Pairs that must not draw each other', exact: true })
    .fill('Alice, Bob\nCarol, Dave')
  await expect(rows).toHaveCount(6)
  await expect(rows).toHaveText(names.map((name) => `Show${name} gives to …`))
  await expect(shown).toHaveCount(0)
  await expectAccessible(page)

  // One name at a time.
  await button('Show who Carol gives to').click()
  await expect(shown).toHaveCount(1)
  await expect(rows.nth(2)).toHaveText(/^HideCarol gives to (Alice|Bob|Erin|Frank)$/)
  await button('Show who Alice gives to').click()
  await expect(shown).toHaveCount(1)
  await expect(rows.nth(0)).toHaveText(/^HideAlice gives to (Carol|Dave|Erin|Frank)$/)
  await expect(rows.nth(2)).toHaveText('ShowCarol gives to …')
  await expectAccessible(page)
  await button('Hide who Alice gives to').click()
  await expect(shown).toHaveCount(0)

  // The organizer's list: everyone gives once and receives once, and the pairs are kept apart.
  await whole.click({ force: true })
  await expect(shown).toHaveCount(6)
  const receivers = await shown.allTextContents()
  expect(receivers.toSorted()).toEqual(names)
  receivers.forEach((receiver, i) => expect(receiver).not.toBe(names[i]))
  expect(receivers[0]).not.toBe('Bob')
  expect(receivers[1]).not.toBe('Alice')
  expect(receivers[2]).not.toBe('Dave')
  expect(receivers[3]).not.toBe('Carol')
  await expect(button('Copy the list')).toBeEnabled()

  // A new draw covers the names again.
  await expect(async () => {
    await button('Draw again').click()
    await expect(shown).toHaveCount(0)
    await whole.click({ force: true })
    await expect(shown).toHaveCount(6)
    expect(await shown.allTextContents()).not.toEqual(receivers)
  }).toPass({ timeout: 15000 })
}
