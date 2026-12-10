// Browser steps for the webcam test (run by tests/e2e/tools.spec.js). The
// browser of the tests has a made-up camera that needs no permission.
import { readFile } from 'node:fs/promises'

export default async function webcamTest({ page, expect, expectAccessible }) {
  const shown = (id) => page.locator(`[data-output="${id}"]`)
  const video = page.locator('video')
  const start = page.getByRole('button', { name: 'Start the camera' })

  await expect(video).toHaveCount(0)
  await start.click()
  await expect(video).toBeVisible()
  await expect.poll(() => video.evaluate((element) => element.videoWidth)).toBeGreaterThan(0)
  const { width, height } = await video.evaluate((element) => ({
    width: element.videoWidth,
    height: element.videoHeight,
  }))
  await expect(shown('size')).toHaveText(new RegExp(`^${width} × ${height} pixels`))
  await expect(shown('ratio')).toHaveText(/^(about )?[\d.]+:[\d.]+$/)
  await expect(shown('rate')).toHaveText(/^[\d.]+ frames per second$/)
  await expect(shown('camera')).not.toHaveText('—')
  // The pictures are counted as they come.
  await expect(shown('measured')).toHaveText(/^[\d.]+ frames per second$/, { timeout: 10_000 })
  const measured = Number.parseFloat(await shown('measured').textContent())
  expect(measured).toBeGreaterThan(1)
  expect(measured).toBeLessThan(130)
  await expectAccessible(page)

  // The picture is shown as in a mirror until it is asked otherwise.
  const flipped = () => video.evaluate((element) => getComputedStyle(element).transform)
  expect(await flipped()).toBe('matrix(-1, 0, 0, 1, 0, 0)')
  await page.getByLabel('Mirror the picture').uncheck()
  expect(await flipped()).toBe('none')

  // The photo is a PNG file of the size of the picture.
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Save a photo' }).click(),
  ])
  expect(download.suggestedFilename()).toBe('webcam-photo.png')
  const file = await readFile(await download.path())
  expect(file.subarray(1, 4).toString()).toBe('PNG')
  expect([file.readUInt32BE(16), file.readUInt32BE(20)]).toEqual([width, height])

  // Stopping switches the camera off.
  await page.evaluate(() => {
    window.camera = document.querySelector('video').srcObject.getTracks()[0]
  })
  await page.getByRole('button', { name: 'Stop the camera' }).click()
  await expect(video).toHaveCount(0)
  expect(await page.evaluate(() => window.camera.readyState)).toBe('ended')

  // A camera that is not allowed.
  await page.evaluate(() => {
    navigator.mediaDevices.getUserMedia = () =>
      Promise.reject(new DOMException('Permission denied', 'NotAllowedError'))
  })
  await start.click()
  await expect(page.locator('[data-tool-error]')).toHaveText(/^The camera was not allowed\./)
  await expect(video).toHaveCount(0)
  await expectAccessible(page)
}
