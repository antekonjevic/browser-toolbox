// Browser steps for the stopwatch (run by tests/e2e/tools.spec.js).
export default async function stopwatch({ page, expect, expectAccessible }) {
  const face = page.getByRole('timer', { name: 'Time', exact: true })
  const button = (name) => page.getByRole('button', { name, exact: true })
  const laps = page.locator('tr[data-lap]')
  // From here on the page's clock stands still unless the test moves it.
  await page.clock.install({ time: new Date('2026-01-31T13:00:00Z') })
  await page.clock.pauseAt(new Date('2026-01-31T13:30:00Z'))

  await expect(face).toHaveText('00:00.00')
  await expect(button('Lap')).toBeDisabled()
  await button('Start').click()
  await page.clock.runFor(10_000)
  await expect(face).toHaveText('00:10.00')
  await expect(page).toHaveTitle(/^00:10 \| Stopwatch/)
  await button('Lap').click()
  await page.clock.runFor(5500)
  await button('Lap').click()
  // A tab that slept for an hour has still counted it.
  await page.clock.fastForward('01:00:00')
  await button('Lap').click()
  await expect(laps).toHaveCount(3)
  await expect(laps.nth(0).locator('th, td')).toHaveText([
    '3',
    '1:00:00.00',
    '1:00:15.50',
    'slowest',
  ])
  await expect(laps.nth(1).locator('th, td')).toHaveText(['2', '00:05.50', '00:15.50', 'fastest'])
  await expect(laps.nth(2).locator('th, td')).toHaveText(['1', '00:10.00', '00:10.00', ''])

  await button('Pause').click()
  await page.clock.runFor(30_000)
  await expect(face).toHaveText('1:00:15.50')
  await expect(page).toHaveTitle(/^Stopwatch/)
  await expect(button('Lap')).toBeDisabled()
  // The accessibility check needs a clock that runs; the stopwatch is paused meanwhile.
  await page.clock.resume()
  await expectAccessible(page)
  await page.clock.pauseAt(new Date('2026-01-31T15:00:00Z'))
  await button('Resume').click()
  await page.clock.runFor(500)
  await expect(face).toHaveText('1:00:16.00')

  await button('Reset').click()
  await expect(face).toHaveText('00:00.00')
  await expect(laps).toHaveCount(0)
  await expect(page.locator('[data-output="laps"]')).toHaveText('No laps yet.')
}
