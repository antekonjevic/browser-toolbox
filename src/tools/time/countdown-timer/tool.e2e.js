// Browser steps for the countdown timer (run by tests/e2e/tools.spec.js).
export default async function countdownTimer({ page, expect, expectAccessible }) {
  const face = page.getByRole('timer', { name: 'Time left' })
  const status = page.locator('[data-output="status"]')
  const button = (name) => page.getByRole('button', { name, exact: true })
  // From here on the page's clock stands still unless the test moves it.
  await page.clock.install({ time: new Date('2026-01-31T13:00:00Z') })
  await page.clock.pauseAt(new Date('2026-01-31T13:30:00Z'))

  await expect(face).toHaveText('00:00')
  await button('Start').click()
  await expect(face).toHaveText('05:00')
  await expect(status).toHaveText('Ends Sat 31 Jan 2026, 13:35')
  await page.clock.runFor(61_000)
  await expect(face).toHaveText('03:59')
  await expect(page).toHaveTitle(/^03:59 \| Countdown timer/)

  await button('Pause').click()
  await page.clock.runFor(600_000)
  await expect(face).toHaveText('03:59')
  await expect(status).toHaveText('Paused')
  // The accessibility check needs a clock that runs; the countdown is paused meanwhile.
  await page.clock.resume()
  await expectAccessible(page)
  await page.clock.pauseAt(new Date('2026-01-31T14:00:00Z'))
  await button('Resume').click()

  // A tab that slept wakes up past the end: the time is up, not negative.
  await page.clock.fastForward('10:00')
  await expect(face).toHaveText('00:00')
  await expect(status).toHaveText('Time is up')
  await expect(page).toHaveTitle(/^Time is up \| Countdown timer/)
  await expect(button('Pause')).toHaveCount(0)
  await button('Reset').click()
  await expect(page).toHaveTitle(/^Countdown timer/)

  // A length typed in, and what cannot be read.
  const length = page.getByRole('textbox', { name: 'Length', exact: true })
  await length.fill('a while')
  await button('Start').click()
  await expect(page.locator('[data-tool-error]')).toContainText('not a length of time')
  await length.fill('1h 30m')
  await button('Start').click()
  await expect(face).toHaveText('1:30:00')
  await button('Reset').click()

  // To a date and time.
  const until = page
    .getByRole('radiogroup', { name: 'Count down' })
    .getByRole('radio', { name: 'To a date and time', exact: true })
  await page.locator(`label[for="${await until.getAttribute('id')}"]`).click()
  await page.getByLabel('Date and time', { exact: true }).fill('2026-02-01T15:10')
  await button('Start').click()
  await expect(face).toHaveText('1d 01:00:00')
  await expect(status).toHaveText('Ends Sun 1 Feb 2026, 15:10')
  await expect(button('Pause')).toHaveCount(0)
  await page.clock.resume()
  await expectAccessible(page)

  // The time in the tab title does not follow to another page.
  await page
    .getByRole('navigation', { name: 'Tools', exact: true })
    .getByRole('link', { name: 'Stopwatch', exact: true })
    .click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Stopwatch')
  await expect(page).toHaveTitle(/^Stopwatch/)
}
