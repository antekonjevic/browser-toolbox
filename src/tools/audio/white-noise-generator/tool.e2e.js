// Browser steps for the white noise generator (run by tests/e2e/tools.spec.js).
import { expectSilence, heard, listenIn, noiseSlope } from '../../../../tests/e2e/listen.js'

export default async function whiteNoiseGenerator({ page, expect, expectAccessible }) {
  await listenIn(page)
  const button = (name) => page.getByRole('button', { name, exact: true })
  const level = async (side) => (await heard(page))[side].level
  const left = page.locator('[data-output="left"]')
  expect(await heard(page)).toBeNull()
  await button('Play').click()
  // Every color has a level of 0.18 of full scale; 60% on the slider leaves 0.36 of that.
  for (const side of ['left', 'right']) {
    await expect.poll(() => level(side)).toBeGreaterThan(0.045)
    expect(await level(side)).toBeLessThan(0.09)
  }
  // White noise is as strong at every frequency.
  await expect.poll(async () => Math.abs((await noiseSlope(page)) - 0)).toBeLessThan(1.2)
  await expect.poll(async () => Math.abs((await noiseSlope(page, 'right')) - 0)).toBeLessThan(1.2)
  await expectAccessible(page)

  // The volume slider, down to nothing.
  await page.getByRole('slider', { name: 'Volume' }).focus()
  await page.keyboard.press('Home')
  await expectSilence(page, expect)
  await page.keyboard.press('End')
  await expect.poll(() => level('left')).toBeGreaterThan(0.14)

  await button('Stop').click()
  await expectSilence(page, expect)
  await expect(button('Play')).toBeVisible()

  // It stops by itself: the time counts down, and the noise dies away at its end.
  await page.clock.install()
  await page.getByLabel('Stop by itself', { exact: true }).selectOption('15')
  await button('Play').click()
  await expect(left).toHaveText('Stops in 15:00')
  await page.clock.fastForward('14:58')
  await expect(left).toHaveText(/^Stops in 00:0[012]$/)
  await expect(button('Play')).toBeVisible()
  await expect(left).toBeEmpty()
  await expectSilence(page, expect, undefined, 15_000)
}
