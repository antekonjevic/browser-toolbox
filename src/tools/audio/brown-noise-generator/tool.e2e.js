// Browser steps for the brown noise generator (run by tests/e2e/tools.spec.js).
import { expectSilence, heard, listenIn, noiseSlope } from '../../../../tests/e2e/listen.js'

export default async function brownNoiseGenerator({ page, expect, expectAccessible }) {
  await listenIn(page)
  const button = (name) => page.getByRole('button', { name, exact: true })
  const level = async (side) => (await heard(page))[side].level
  expect(await heard(page)).toBeNull()
  await button('Play').click()
  // Every color has a level of 0.18 of full scale; 60% on the slider leaves 0.36 of that.
  for (const side of ['left', 'right']) {
    await expect.poll(() => level(side)).toBeGreaterThan(0.045)
    expect(await level(side)).toBeLessThan(0.09)
  }
  // Brown noise loses 6 dB with every octave.
  await expect.poll(async () => Math.abs((await noiseSlope(page)) - -6)).toBeLessThan(1.2)
  await expect.poll(async () => Math.abs((await noiseSlope(page, 'right')) - -6)).toBeLessThan(1.2)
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
}
