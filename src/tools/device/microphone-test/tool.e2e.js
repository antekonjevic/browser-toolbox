// Browser steps for the microphone test (run by tests/e2e/tools.spec.js).

// A microphone that hums one steady tone, a fifth of full scale high, in place
// of a real one: its level is known, and it needs no permission.
function hum() {
  navigator.mediaDevices.getUserMedia = async () => {
    const context = new AudioContext()
    const tone = context.createOscillator()
    const volume = context.createGain()
    const out = context.createMediaStreamDestination()
    volume.gain.value = 0.2
    tone.connect(volume).connect(out)
    tone.start()
    ;[window.microphone] = out.stream.getTracks()
    return out.stream
  }
}

export default async function microphoneTest({ page, expect, expectAccessible }) {
  const shown = (id) => page.locator(`[data-output="${id}"]`)
  const meter = page.getByRole('meter', { name: 'Level' })
  const audio = page.locator('audio')
  const start = page.getByRole('button', { name: 'Start the microphone' })

  await expect(meter).toHaveCount(0)
  await page.evaluate(hum)
  await start.click()
  await expect(meter).toBeVisible()
  await expect(shown('microphone')).not.toHaveText('—')
  await expect(shown('verdict')).toHaveText('The microphone works: it picks up sound.')
  // A sine wave of that height is 17 dB below full scale.
  await expect(shown('level')).toHaveText(/^\u{2212}1[67](\.\d)? dB$/u)
  await expect(shown('loudest')).toHaveText(/^\u{2212}1[67](\.\d)? dB$/u)
  await expect(meter).toHaveAttribute('aria-valuenow', /^7[12]$/)
  const mark = await page.locator('[class*="mark"]').evaluate((element) => element.style.left)
  expect(mark).toMatch(/^7[12]%$/)
  await expectAccessible(page)

  // A recording can be played back.
  await page.getByRole('button', { name: 'Record 5 seconds' }).click()
  await page.waitForTimeout(1200)
  await page.getByRole('button', { name: 'Stop recording' }).click()
  await expect(audio).toHaveAttribute('src', /^blob:/)
  await expect
    .poll(() => audio.evaluate((element) => element.readyState), { timeout: 10_000 })
    .toBeGreaterThan(0)
  await expect(page.getByRole('button', { name: 'Record 5 seconds' })).toBeVisible()
  await expectAccessible(page)

  // Stopping switches the microphone off; the recording stays.
  await page.getByRole('button', { name: 'Stop the microphone' }).click()
  await expect(meter).toHaveCount(0)
  await expect(audio).toHaveCount(1)
  expect(await page.evaluate(() => window.microphone.readyState)).toBe('ended')

  // A microphone that is not allowed.
  await page.evaluate(() => {
    navigator.mediaDevices.getUserMedia = () =>
      Promise.reject(new DOMException('Permission denied', 'NotAllowedError'))
  })
  await start.click()
  await expect(page.locator('[data-tool-error]')).toHaveText(/^The microphone was not allowed\./)
  await expectAccessible(page)
}
