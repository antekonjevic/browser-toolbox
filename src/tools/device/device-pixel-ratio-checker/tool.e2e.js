// Browser steps for the device pixel ratio checker (run by tests/e2e/tools.spec.js).
export default async function devicePixelRatioChecker({ page, expect, expectAccessible }) {
  const shown = (id) => page.locator(`[data-output="${id}"]`)
  const code = page.getByRole('textbox', { name: 'In code' })

  const ratio = await page.evaluate(() => window.devicePixelRatio)
  await expect(shown('ratio')).toHaveText(String(ratio))
  await expect(code).toHaveValue(new RegExp(`window\\.devicePixelRatio // ${ratio}\\n`))
  await expectAccessible(page)

  // The number follows the screen: here, one that is three times as sharp.
  const session = await page.context().newCDPSession(page)
  // The emulated screen tells the page of a change only when its size changes as well.
  const sharper = (deviceScaleFactor, width = 1000) =>
    session.send('Emulation.setDeviceMetricsOverride', {
      width,
      height: 700,
      deviceScaleFactor,
      mobile: false,
    })
  await sharper(3)
  await expect(shown('ratio')).toHaveText('3')
  await expect(shown('dots')).toHaveText('3dppx, or 288 dpi')
  await expect(shown('image')).toHaveText('3x')
  await expect(shown('meaning')).toContainText('a square of 1 px covers 9 pixels')
  await expect(code).toHaveValue(/@media \(min-resolution: 3dppx\) \{/)

  // And follows it again: the watch is set anew after every change.
  await sharper(1.5, 900)
  await expect(shown('ratio')).toHaveText('1.5')
  await expect(shown('image')).toHaveText('2x')
  await sharper(1, 1000)
  await expect(shown('ratio')).toHaveText('1')
  await expect(shown('meaning')).toHaveText('One CSS pixel is one pixel of the screen.')
}
