// Browser steps for the Pomodoro timer (run by tests/e2e/tools.spec.js).
export default async function pomodoroTimer({ page, expect, expectAccessible }) {
  const face = page.getByRole('timer', { name: 'Time left' })
  const phase = page.locator('[data-output="phase"]')
  const finished = page.locator('[data-output="finished"]')
  const button = (name) => page.getByRole('button', { name, exact: true })
  // From here on the page's clock stands still unless the test moves it.
  await page.clock.install({ time: new Date('2026-01-31T13:00:00Z') })
  await page.clock.pauseAt(new Date('2026-01-31T13:30:00Z'))

  await expect(phase).toHaveText('Focus, round 1')
  await expect(face).toHaveText('25:00')
  await button('Start').click()
  await page.clock.runFor(10 * 60_000)
  await expect(face).toHaveText('15:00')
  await expect(page).toHaveTitle(/^15:00 Focus, round 1 \| Pomodoro timer/)

  // The round runs out: the break starts by itself.
  await page.clock.runFor(15 * 60_000)
  await expect(phase).toHaveText('Short break after round 1')
  await expect(face).toHaveText('05:00')
  await expect(finished).toHaveText('Focus rounds finished: 1')
  await page.clock.runFor(5 * 60_000)
  await expect(phase).toHaveText('Focus, round 2')

  await button('Pause').click()
  await page.clock.runFor(60_000)
  await expect(face).toHaveText('25:00')
  await expect(page).toHaveTitle(/^Pomodoro timer/)
  // The accessibility check needs a clock that runs; nothing here counts from now on.
  await page.clock.resume()
  await expectAccessible(page)
  await button('Skip').click()
  await expect(phase).toHaveText('Short break after round 2')
  await expect(finished).toHaveText('Focus rounds finished: 1')

  // Other lengths.
  await button('Reset').click()
  await page.getByRole('textbox', { name: 'Focus', exact: true }).fill('50')
  await expect(face).toHaveText('50:00')
  await page.getByRole('textbox', { name: 'Focus', exact: true }).fill('0')
  await expect(page.getByText('Enter a number from 1 to 180.')).toBeVisible()
  await expect(face).toHaveText('50:00')
  await expectAccessible(page)
}
