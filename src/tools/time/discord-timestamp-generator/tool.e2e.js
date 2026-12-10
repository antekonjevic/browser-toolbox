// Extra browser steps for the Discord timestamp generator (run by
// tests/e2e/tools.spec.js). The browser's time zone is UTC there.
export default async function discordTimestamps({ page, expect, expectAccessible }) {
  const row = (style) => page.locator(`[data-style="${style}"]`)
  await expect(row('R')).toContainText('now')

  await page.getByLabel('Date and time, in your time zone').fill('2030-01-01T00:00')
  await expect(row('t')).toContainText('<t:1893456000:t>')
  await expect(row('t')).toContainText('12:00 AM')
  await expect(row('D')).toContainText('January 1, 2030')
  await expect(row('d')).toContainText('01/01/2030')
  await expect(row('R')).toContainText(/in \d+ years/)
  await expectAccessible(page)
}
