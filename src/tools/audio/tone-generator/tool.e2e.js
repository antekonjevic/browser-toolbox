// Browser steps for the tone generator (run by tests/e2e/tools.spec.js).
import { expectSilence, expectTones, heard, listenIn } from '../../../../tests/e2e/listen.js'

export default async function toneGenerator({ page, expect, expectAccessible }) {
  await listenIn(page)
  const button = (name) => page.getByRole('button', { name, exact: true })
  const choose = async (group, name) => {
    const radio = page
      .getByRole('radiogroup', { name: group })
      .getByRole('radio', { name, exact: true })
    await page.locator(`label[for="${await radio.getAttribute('id')}"]`).click()
  }
  const frequency = page.getByLabel('Frequency', { exact: true })
  const note = page.locator('[data-output="note"]')

  // Nothing sounds before Play.
  expect(await heard(page)).toBeNull()
  await expect(note).toHaveText('A4')
  await button('Play').click()
  await expectTones(page, expect, [440])
  await expectTones(page, expect, [440], { side: 'right' })
  // 40% on the slider is 0.16 of full scale. A sine has 0.707 of its peak as its
  // level, and a tone on both speakers has 0.707 of itself on each.
  await expect.poll(async () => (await heard(page)).left.level).toBeCloseTo(0.08, 2)

  // A new frequency while it plays.
  await frequency.fill('1000')
  await expectTones(page, expect, [1000])
  await expect(note).toHaveText('B5 + 21 cents')
  await expect(page.locator('[data-output="wavelength"]')).toHaveText('34.3 cm')

  // A square wave has the odd multiples of its frequency in it.
  await choose('Wave', 'Square')
  await expectTones(page, expect, [1000, 3000], { within: 12 })
  await choose('Wave', 'Sine')
  await expectTones(page, expect, [1000])

  // One speaker only.
  await choose('Speaker', 'Left')
  await expectSilence(page, expect, 'right')
  await expectTones(page, expect, [1000])
  await choose('Speaker', 'Right')
  await expectSilence(page, expect, 'left')
  await expectTones(page, expect, [1000], { side: 'right' })
  await choose('Speaker', 'Both')

  // The slider moves a step of pitch at a time, and the volume follows its slider.
  const pitch = page.getByRole('slider', { name: 'Frequency on a slider, 20 to 20,000 Hz' })
  await pitch.focus()
  await page.keyboard.press('ArrowRight')
  await expect(frequency).toHaveValue('1010')
  await expectTones(page, expect, [1010])
  await page.getByRole('slider', { name: 'Volume' }).focus()
  await page.keyboard.press('End')
  await expect.poll(async () => (await heard(page)).left.level).toBeCloseTo(0.5, 2)
  await page.keyboard.press('Home')
  await expectSilence(page, expect)
  await page.keyboard.press('PageUp')
  await expectAccessible(page)

  // What is no frequency is said, and the tone stays as it was.
  await frequency.fill('99999')
  await expect(page.getByText('Enter a number from 1 to 22000.')).toBeVisible()
  await expectTones(page, expect, [1010])

  await button('Stop').click()
  await expectSilence(page, expect)
  await expect(button('Play')).toBeVisible()
}
