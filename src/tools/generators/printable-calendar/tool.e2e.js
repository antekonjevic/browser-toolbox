// Extra browser steps for the printable calendar (run by tests/e2e/tools.spec.js).
export default async function printableCalendar({ page, expect, expectAccessible }) {
  const pages = async () =>
    (await page.pdf({ preferCSSPageSize: true })).toString('latin1').match(/\/Type\s*\/Page\b/g)
      .length
  const onPaper = async (check) => {
    await page.emulateMedia({ media: 'print' })
    await check()
    await page.emulateMedia({ media: 'screen' })
  }

  // March 2026 needs six weeks when a week starts on Monday: the tallest month there is.
  await page.getByRole('combobox', { name: 'Month' }).selectOption({ label: 'March' })
  await page.getByRole('textbox', { name: 'Year' }).fill('2026')
  const month = page.getByRole('region', { name: 'Calendar for March 2026' })
  await expect(month.getByRole('row')).toHaveCount(7)
  await expect(month.getByRole('row').nth(1).getByRole('cell').last()).toHaveText('1')
  await expectAccessible(page)
  await onPaper(async () => {
    await expect(page.locator('[data-print-root] h2')).toHaveText('March 2026')
    await expect(page.getByRole('heading', { level: 1 })).toBeHidden()
    expect(await pages()).toBe(1)
  })

  await page.getByRole('combobox', { name: 'Paper' }).selectOption({ label: 'US Letter' })
  await onPaper(async () => expect(await pages(), 'a month on Letter').toBe(1))

  await page.getByRole('radiogroup', { name: 'Calendar for' }).getByText('A whole year').click()
  const year = page.getByRole('region', { name: 'Calendar for 2026' })
  await expect(year.getByRole('table')).toHaveCount(12)
  await expect(year.getByRole('table', { name: 'December' })).toBeVisible()
  await expectAccessible(page)
  await onPaper(async () => expect(await pages(), 'a year on Letter').toBe(1))
  await page.getByRole('combobox', { name: 'Paper' }).selectOption({ label: 'A4' })
  await onPaper(async () => expect(await pages(), 'a year on A4').toBe(1))
}
