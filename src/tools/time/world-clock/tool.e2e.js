// Browser steps for the world clock (run by tests/e2e/tools.spec.js).
export default async function worldClock({ page, expect, expectAccessible }) {
  const clocks = page.locator('tr[data-clock]')
  const cells = (row) => clocks.nth(row).locator('th, td')
  await expect(clocks).toHaveCount(5)
  await expect(cells(0)).toHaveText([
    'UTC',
    /^\d{2}:\d{2}:\d{2}$/,
    /^[A-Z][a-z]{2} \d{1,2} [A-Z][a-z]{2} \d{4}$/,
    'UTC',
    'your time',
  ])
  await expect(cells(3).first()).toHaveText('Tokyo')
  await expect(cells(3).nth(3)).toHaveText('UTC+9')
  await expect(cells(3).nth(4)).toHaveText('9 hours ahead')

  // The clocks run: the seconds change.
  const first = await cells(0).nth(1).textContent()
  await expect(cells(0).nth(1)).not.toHaveText(first, { timeout: 3000 })
  await expectAccessible(page)

  await page.getByRole('textbox', { name: 'Places (one on each line)' }).fill('Kathmandu\nAtlantis')
  await expect(clocks).toHaveCount(2)
  await expect(cells(1)).toHaveText([
    'Kathmandu',
    /^\d{2}:\d{2}:\d{2}$/,
    /\d{4}$/,
    'UTC+5:45',
    '5 hours 45 minutes ahead',
  ])
  await expect(page.locator('[data-tool-error]')).toContainText('Not found: Atlantis.')

  const twelve = page
    .getByRole('radiogroup', { name: 'Clock' })
    .getByRole('radio', { name: '12-hour', exact: true })
  await page.locator(`label[for="${await twelve.getAttribute('id')}"]`).click()
  await expect(cells(1).nth(1)).toHaveText(/^\d{1,2}:\d{2}:\d{2} [AP]M$/)
}
