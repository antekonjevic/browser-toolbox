// Browser steps for the bracket generator (run by tests/e2e/tools.spec.js).
export default async function bracketGenerator({ page, expect, expectAccessible }) {
  const sheet = page.getByRole('region', { name: 'Bracket' })
  const names = page.getByRole('textbox', { name: 'Players or teams (one per line)', exact: true })
  const matches = (round) =>
    sheet.getByRole('list', { name: round, exact: true }).getByRole('listitem')
  const order = (label) => page.getByRole('radiogroup', { name: 'Order' }).getByText(label).click()
  const list = (count) => Array.from({ length: count }, (_, i) => `Player ${i + 1}`).join('\n')
  const pages = async () => {
    await page.emulateMedia({ media: 'print' })
    await expect(page.locator('[data-print-root] [data-match]').first()).toBeVisible()
    await expect(page.getByRole('heading', { level: 1 })).toBeHidden()
    const pdf = await page.pdf({ preferCSSPageSize: true })
    await page.emulateMedia({ media: 'screen' })
    return pdf.toString('latin1').match(/\/Type\s*\/Page\b/g).length
  }

  // Six seeded players: the first two start in the semifinals.
  await expect(sheet).toHaveCount(0)
  await names.fill(list(6))
  await order('Seeded as listed')
  await page.getByRole('textbox', { name: 'Title', exact: true }).fill('Spring cup')
  await expect(matches('Quarterfinals')).toHaveText([
    'Player 1bye',
    'Player 4Player 5',
    'Player 2bye',
    'Player 3Player 6',
  ])
  await expect(matches('Semifinals')).toHaveText(['Player 1', 'Player 2'])
  await expect(matches('Final')).toHaveCount(1)
  await expect(matches('Champion')).toHaveCount(1)
  await expect(sheet.getByRole('heading', { level: 2 })).toHaveText('Spring cup')
  await expect(page.getByRole('button', { name: 'Draw again' })).toHaveCount(0)
  await expectAccessible(page)
  expect(await pages()).toBe(1)

  // The largest bracket, drawn at random, on one page.
  await names.fill(list(32))
  await order('Random draw')
  await expect(matches('Round of 32')).toHaveCount(16)
  const first = await matches('Round of 32').allTextContents()
  await page.getByRole('button', { name: 'Draw again' }).click()
  await expect.poll(() => matches('Round of 32').allTextContents()).not.toEqual(first)
  expect(await pages()).toBe(1)
  // The rounds stand beside each other, each match between the two it follows.
  const top = (round, at) =>
    matches(round)
      .nth(at)
      .evaluate((match) => match.getBoundingClientRect().top)
  expect(await top('Round of 16', 0)).toBeGreaterThan(await top('Round of 32', 0))
  expect(await top('Round of 16', 0)).toBeLessThan(await top('Round of 32', 1))

  await names.fill('Only me')
  await expect(page.locator('[data-tool-error]')).toHaveText(
    'A bracket needs at least two players, one per line.',
  )
}
