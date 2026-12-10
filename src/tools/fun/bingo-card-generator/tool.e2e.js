// Browser steps for the bingo card generator (run by tests/e2e/tools.spec.js).
export default async function bingoCardGenerator({ page, expect, expectAccessible }) {
  const sheet = page.getByRole('region', { name: 'Bingo cards' })
  const cards = sheet.getByRole('table')
  const count = page.getByRole('textbox', { name: 'Number of cards', exact: true })
  const pages = async () => {
    await page.emulateMedia({ media: 'print' })
    await expect(page.locator('[data-print-root] table').first()).toBeVisible()
    await expect(page.getByRole('heading', { level: 1 })).toBeHidden()
    const pdf = await page.pdf({ preferCSSPageSize: true })
    await page.emulateMedia({ media: 'screen' })
    return pdf.toString('latin1').match(/\/Type\s*\/Page\b/g).length
  }

  // Four classic cards: B I N G O over five rows, the middle square free.
  await expect(cards).toHaveCount(4)
  const first = cards.first()
  await expect(first.getByRole('columnheader')).toHaveText(['B', 'I', 'N', 'G', 'O'])
  await expect(first.getByRole('cell')).toHaveCount(25)
  await expect(first.getByRole('cell').nth(12)).toHaveText('FREE')
  const numbers = (await first.getByRole('cell').allTextContents()).filter(
    (text) => text !== 'FREE',
  )
  expect(new Set(numbers).size).toBe(24)
  expect(numbers.every((text) => Number(text) >= 1 && Number(text) <= 75)).toBe(true)
  await expectAccessible(page)

  // Four cards to a page.
  expect(await pages()).toBe(1)
  await count.fill('6')
  await expect(cards).toHaveCount(6)
  expect(await pages()).toBe(2)

  await page.getByRole('button', { name: 'New cards' }).click()
  await expect
    .poll(() => first.getByRole('cell').allTextContents())
    .not.toEqual(expect.arrayContaining(numbers))

  // Cards of words, long ones among them, still four to a page.
  await page
    .getByRole('radiogroup', { name: 'Fill the cards with' })
    .getByText('Your words')
    .click()
  await expect(sheet).toHaveCount(0)
  const words = Array.from({ length: 30 }, (_, i) =>
    i % 3 === 0 ? `Somebody mentions thing number ${i}` : `Thing ${i}`,
  )
  await page
    .getByRole('textbox', { name: 'Words (one per line)', exact: true })
    .fill(words.join('\n'))
  await page.getByRole('textbox', { name: 'Title', exact: true }).fill('Meeting bingo')
  await count.fill('4')
  await expect(cards).toHaveCount(4)
  await expect(first.locator('caption')).toHaveText('Meeting bingo')
  await expect(first.getByRole('columnheader')).toHaveCount(0)
  await expect(first.getByRole('cell').nth(12)).toHaveText('FREE')
  await expectAccessible(page)
  expect(await pages()).toBe(1)

  await page.getByRole('switch', { name: 'Free middle square' }).click({ force: true })
  await expect(first.getByRole('cell').filter({ hasText: /^FREE$/ })).toHaveCount(0)
}
