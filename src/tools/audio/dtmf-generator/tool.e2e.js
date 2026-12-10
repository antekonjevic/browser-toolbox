// Browser steps for the DTMF tone generator (run by tests/e2e/tools.spec.js).
import { readFile } from 'node:fs/promises'
import { expectSilence, expectTones, listenIn, starts } from '../../../../tests/e2e/listen.js'

export default async function dtmfGenerator({ page, expect, expectAccessible }) {
  await listenIn(page)
  const button = (name) => page.getByRole('button', { name, exact: true })
  const keys = page.getByLabel('Keys to play', { exact: true })
  const tone = page.getByLabel('Tone length', { exact: true })
  const said = page.locator('[data-output="said"]')

  // A long tone, so that there is time to listen to each key.
  await tone.fill('1000')
  await button('Key 5').click()
  await expect(said).toHaveText('5: 770 Hz + 1336 Hz')
  await expectTones(page, expect, [770, 1336])
  await expectTones(page, expect, [770, 1336], { side: 'right' })
  await button('Key #').click()
  await expectTones(page, expect, [941, 1477])
  await button('Key A').click()
  await expectTones(page, expect, [697, 1633])
  await expect(keys).toHaveValue('5#A')
  await expectSilence(page, expect)
  await expectAccessible(page)

  // A typed number: seven tones in one sound, and the button to stop it.
  await keys.fill('555-0123')
  await tone.fill('150')
  await button('Play the keys').click()
  await expect(said).toHaveText('7 tones in 1.65 seconds')
  const played = (await starts(page)).at(-1)
  expect(played.seconds).toBeCloseTo(1.65, 3)
  await expect(button('Play the keys')).toBeVisible()
  await expectSilence(page, expect)
  await page.getByLabel('Gap between tones', { exact: true }).fill('2000')
  await button('Play the keys').click()
  await button('Stop').click()
  await expect(button('Play the keys')).toBeVisible()
  await expectSilence(page, expect)

  // The same sequence as a file.
  await page.getByLabel('Gap between tones', { exact: true }).fill('100')
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    button('Save as a WAV file').click(),
  ])
  expect(download.suggestedFilename()).toBe('dtmf-5550123.wav')
  const file = await readFile(await download.path())
  expect(file.subarray(0, 4).toString('latin1')).toBe('RIFF')
  expect(file.subarray(8, 12).toString('latin1')).toBe('WAVE')
  expect(file.readUInt32LE(24)).toBe(44100)
  expect(file.length).toBe(44 + Math.ceil(1.65 * 44100) * 2)

  // What is no key is said.
  await keys.fill('555-FILM')
  await button('Play the keys').click()
  await expect(page.locator('[data-tool-error]')).toContainText('is not a key')
  await tone.fill('5')
  await expect(page.getByText('Enter a number from 40 to 2000.')).toBeVisible()
}
