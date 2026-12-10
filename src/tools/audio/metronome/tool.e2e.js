// Browser steps for the metronome (run by tests/e2e/tools.spec.js).
import { expectSilence, heard, listenIn, starts } from '../../../../tests/e2e/listen.js'

export default async function metronome({ page, expect, expectAccessible }) {
  await listenIn(page)
  const button = (name) => page.getByRole('button', { name, exact: true })
  const tempo = page.getByLabel('Tempo', { exact: true })
  const dots = page.locator('[data-output="dots"]')
  /** The seconds between the clicks handed to the sound system since `from`. */
  const gaps = async (from = 0) => {
    const times = (await starts(page)).slice(from).map(({ at }) => at)
    return times.slice(1).map((time, i) => Number((time - times[i]).toFixed(6)))
  }

  await expect(page.locator('[data-output="name"]')).toHaveText('Allegro')
  await expect(page.locator('[data-output="bar"]')).toHaveText('2 s')
  await button('Start').click()
  // 120 beats a minute: the clicks are exactly half a second apart, whatever the page does.
  await expect.poll(async () => (await starts(page)).length, { timeout: 10_000 }).toBeGreaterThan(4)
  expect((await gaps()).slice(0, 4)).toEqual([0.5, 0.5, 0.5, 0.5])
  // They can be heard: the click is a tone of 1,000 Hz, on the first beat of 1,500.
  await expect
    .poll(async () =>
      (await heard(page)).left.peaks.slice(0, 2).map(({ hertz }) => Math.round(hertz / 100)),
    )
    .toEqual(expect.arrayContaining([10]))
  // The dots follow the beats of the bar.
  for (const beat of ['1', '2', '3', '0']) await expect(dots).toHaveAttribute('data-beat', beat)

  // A faster tempo from the next beat on.
  await tempo.fill('240')
  const before = (await starts(page)).length
  await expect.poll(async () => (await starts(page)).length).toBeGreaterThan(before + 4)
  expect((await gaps(before + 1)).slice(0, 3)).toEqual([0.25, 0.25, 0.25])
  await expect(page.locator('[data-output="name"]')).toHaveText('Prestissimo')
  await expectAccessible(page)

  await button('Stop').click()
  const stopped = (await starts(page)).length
  await expectSilence(page, expect)
  expect((await starts(page)).length).toBe(stopped)
  await expect(dots).not.toHaveAttribute('data-beat')

  // Tapping sets the tempo: four taps, three quarters of a second apart.
  await page.clock.install()
  await page.clock.pauseAt(Date.now() + 60_000)
  for (let i = 0; i < 4; i++) {
    await button('Tap the tempo').click()
    await page.clock.runFor(750)
  }
  await expect(tempo).toHaveValue('80')
  await expect(
    page.getByRole('slider', { name: 'Tempo on a slider, 20 to 300 BPM' }),
  ).toHaveAttribute('aria-valuetext', '80 BPM')
  await page.clock.resume()

  // A bar of three, and what is no tempo.
  await page.getByLabel('Beats in a bar', { exact: true }).selectOption('3')
  await expect(dots.locator('> *')).toHaveCount(3)
  await tempo.fill('1000')
  await expect(page.getByText('Enter a number from 20 to 300.')).toBeVisible()
}
