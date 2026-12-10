// Browser steps for the typing speed test (run by tests/e2e/tools.spec.js).
export default async function typingTest({ page, expect, expectAccessible }) {
  const box = page.getByRole('textbox', { name: 'Type the words here', exact: true })
  const words = page.locator('[data-word]')
  const time = page.locator('[data-output="time"]')
  const result = (id) => page.locator(`[data-output="${id}"]`)

  await expect(words).toHaveCount(30)
  await expect(time).toHaveText('30 s left')
  await expectAccessible(page)
  // From here on the page's clock stands still unless the test moves it.
  await page.clock.install({ time: new Date('2026-01-31T13:00:00Z') })
  await page.clock.pauseAt(new Date('2026-01-31T13:30:00Z'))

  await page
    .getByRole('radiogroup', { name: 'Length of the test' })
    .getByText('15 s', { exact: true })
    .click()
  await expect(time).toHaveText('15 s left')
  const targets = await words.allTextContents()
  expect(targets.every((word) => /^[a-z]+$/.test(word))).toBe(true)

  // Five words typed by hand, the fourth with a slip.
  await box.click()
  for (const word of [targets[0], targets[1], targets[2], 'zzz', targets[4]]) {
    await page.keyboard.type(`${word} `)
  }
  await expect(words.nth(3)).toHaveAttribute('data-word', 'wrong')
  await expect(words.nth(4)).toHaveAttribute('data-word', 'right')
  await expect(words.nth(5)).toHaveAttribute('data-word', 'current')
  await expect(box).toHaveValue('')
  await page.clock.runFor(10_000)
  await expect(time).toHaveText('5 s left')
  await page.clock.runFor(5000)
  await expect(time).toHaveText('Time is up')
  await expect(box).toBeDisabled()

  const credit = [0, 1, 2, 4].reduce((sum, at) => sum + targets[at].length + 1, 0)
  await expect(result('wpm')).toHaveText(String(Math.round(credit / 5 / 0.25)))
  await expect(result('correct')).toHaveText('4')
  await expect(result('wrong')).toHaveText('1')
  await page.clock.resume()
  await expectAccessible(page)

  await page.getByRole('button', { name: 'New test' }).click()
  await expect(result('wpm')).toHaveCount(0)
  await expect(time).toHaveText('15 s left')
  await expect(box).toBeFocused()
  await expect.poll(() => words.allTextContents()).not.toEqual(targets)
}
