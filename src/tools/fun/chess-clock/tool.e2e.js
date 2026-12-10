// Browser steps for the chess clock (run by tests/e2e/tools.spec.js).
export default async function chessClock({ page, expect, expectAccessible }) {
  const face = (player) =>
    page.getByRole('timer', { name: `Time of Player ${player}`, exact: true })
  const button = (name) => page.getByRole('button', { name, exact: true })
  const status = page.locator('[data-output="status"]')
  // From here on the page's clock stands still unless the test moves it.
  await page.clock.install({ time: new Date('2026-01-31T13:00:00Z') })
  await page.clock.pauseAt(new Date('2026-01-31T13:30:00Z'))

  await expect(face(1)).toHaveText('05:00')
  await expect(status).toHaveText('Press Start: Player 1 moves first.')
  await page.getByRole('textbox', { name: 'Minutes for each player', exact: true }).fill('1')
  await page.getByRole('textbox', { name: 'Seconds added after each move', exact: true }).fill('5')
  await expect(face(2)).toHaveText('01:00')
  await button('Start').click()
  await expect(status).toHaveText('Player 1 to move.')
  await expect(button('End turn: Player 2')).toBeDisabled()

  await page.clock.runFor(20_000)
  await expect(face(1)).toHaveText('00:40')
  await expect(face(2)).toHaveText('01:00')
  await expect(page).toHaveTitle(/^00:40 Player 1 \| Chess clock/)
  await button('End turn: Player 1').click()
  await expect(face(1)).toHaveText('00:45')
  await expect(status).toHaveText('Player 2 to move.')
  await page.clock.runFor(30_000)
  await expect(face(2)).toHaveText('00:30')
  await expect(page.locator('[data-output="moves"]')).toHaveText(['1 move', '0 moves'])

  await button('Pause').click()
  await page.clock.runFor(60_000)
  await expect(face(2)).toHaveText('00:30')
  // The accessibility check needs a clock that runs; the game is paused meanwhile.
  await page.clock.resume()
  await expectAccessible(page)
  await page.clock.pauseAt(new Date('2026-01-31T15:00:00Z'))
  await button('Resume').click()

  // The last ten seconds show tenths; a tab that slept has still counted the time.
  await page.clock.runFor(20_500)
  await expect(face(2)).toHaveText('00:09.5')
  await page.clock.fastForward('01:00')
  await expect(face(2)).toHaveText('00:00.0')
  await expect(status).toHaveText('Player 2 ran out of time.')
  await expect(face(1)).toHaveText('00:45')
  await expect(button('End turn: Player 2')).toBeDisabled()
  await expect(button('Pause')).toHaveCount(0)

  await button('Reset').click()
  await expect(face(1)).toHaveText('01:00')
  await expect(button('Start')).toBeEnabled()
}
