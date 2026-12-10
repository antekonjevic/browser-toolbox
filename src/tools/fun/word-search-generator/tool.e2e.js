// Browser steps for the word search generator (run by tests/e2e/tools.spec.js).
export default async function wordSearchGenerator({ page, expect, expectAccessible }) {
  const sheet = page.getByRole('region', { name: 'Word search' })
  const words = page.getByRole('textbox', { name: 'Words (one per line)', exact: true })
  const cells = sheet.getByRole('cell')
  const pages = async () =>
    (await page.pdf({ preferCSSPageSize: true })).toString('latin1').match(/\/Type\s*\/Page\b/g)
      .length

  await expect(sheet).toHaveCount(0)
  await words.fill('planet\ncomet\nmoon\nstar\ngalaxy\nasteroid')
  await page.getByRole('textbox', { name: 'Title', exact: true }).fill('Space')
  await expect(cells).toHaveCount(144)
  await expect(sheet.getByRole('heading', { level: 2 })).toHaveText('Space')
  await expect(sheet.getByRole('list', { name: 'Words to find' }).getByRole('listitem')).toHaveText(
    ['asteroid', 'comet', 'galaxy', 'moon', 'planet', 'star'],
  )
  await expectAccessible(page)

  // The answers are marked in the puzzle that is shown; shuffling makes another one.
  const letters = () => cells.allTextContents()
  const first = await letters()
  await page.getByRole('switch', { name: 'Show the answers' }).click({ force: true })
  const marked = sheet.locator('td[data-answer]')
  await expect.poll(() => marked.count()).toBeGreaterThan(12)
  expect(await marked.count()).toBeLessThanOrEqual(33)
  expect(await letters()).toEqual(first)
  await expectAccessible(page)
  await page.getByRole('button', { name: 'Shuffle again' }).click()
  await expect.poll(letters).not.toEqual(first)

  // The largest puzzle there is, with forty words, prints on one page.
  await page.getByRole('textbox', { name: 'Grid size', exact: true }).fill('30')
  await words.fill(
    Array.from({ length: 40 }, (_, i) => `puzzle word ${'abcdefghij'[i % 10]}${i}`).join('\n'),
  )
  await expect(cells).toHaveCount(900)
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('[data-print-root] table')).toBeVisible()
  await expect(page.getByRole('heading', { level: 1 })).toBeHidden()
  expect(await pages()).toBe(1)
  await page.emulateMedia({ media: 'screen' })

  await words.fill('extraordinarily')
  await page.getByRole('textbox', { name: 'Grid size', exact: true }).fill('8')
  await expect(page.locator('[data-tool-error]')).toHaveText(
    '“extraordinarily” has 15 letters and does not fit a grid of 8 by 8. Make the grid larger.',
  )
}
