// Browser steps for the screen resolution checker (run by tests/e2e/tools.spec.js).
export default async function screenResolutionChecker({ page, expect, expectAccessible }) {
  const shown = (id) => page.locator(`[data-output="${id}"]`)
  const real = await page.evaluate(() => ({
    width: window.screen.width,
    height: window.screen.height,
    depth: window.screen.colorDepth,
    ratio: window.devicePixelRatio,
  }))
  await expect(shown('screen')).toHaveText(`${real.width} × ${real.height}`)
  await expect(shown('ratio')).toHaveText(String(real.ratio))
  await expect(shown('colors')).toHaveText(`${real.depth}-bit`)
  await expect(shown('orientation')).toHaveText(real.height > real.width ? 'Portrait' : 'Landscape')
  await expect(page.getByRole('textbox', { name: 'To paste into a message' })).toHaveValue(
    new RegExp(`^Screen: ${real.width} × ${real.height} CSS pixels\\nPhysical pixels: `),
  )
  await expectAccessible(page)

  // A screen of 1920 × 1080 that shows everything twice as large.
  const session = await page.context().newCDPSession(page)
  await session.send('Emulation.setDeviceMetricsOverride', {
    width: 1000,
    height: 700,
    screenWidth: 1920,
    screenHeight: 1080,
    deviceScaleFactor: 2,
    mobile: false,
  })
  await expect(shown('screen')).toHaveText('1920 × 1080')
  await expect(shown('physical')).toHaveText('3840 × 2160')
  await expect(shown('name')).toHaveText('4K UHD (2160p)')
  await expect(shown('ratio')).toHaveText('2')
  await expect(shown('shape')).toHaveText('16:9')
}
