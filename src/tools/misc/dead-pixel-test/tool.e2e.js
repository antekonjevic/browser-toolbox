// Browser steps for the dead pixel test (run by tests/e2e/tools.spec.js).
export default async function deadPixelTest({ page, expect, expectAccessible }) {
  const box = page.locator('[data-screen]')
  const start = page.getByRole('button', { name: 'Start the test' })
  const color = () => box.evaluate((element) => getComputedStyle(element).backgroundColor)

  await expect(page.locator('[data-output="colors"] li')).toHaveCount(6)
  await expectAccessible(page)

  await start.click()
  await expect(box).toHaveAttribute('data-screen', 'Black')
  await expect(box).toBeFocused()
  expect(await color()).toBe('rgb(0, 0, 0)')
  // The color covers everything.
  const covered = await box.evaluate((element) => {
    const { width, height } = element.getBoundingClientRect()
    return width >= window.innerWidth && height >= window.innerHeight
  })
  expect(covered).toBe(true)
  await expect(page.getByText(/Click or press Space for the next color/)).toBeVisible()
  await expectAccessible(page)

  await page.keyboard.press('Space')
  await expect(box).toHaveAttribute('data-screen', 'White')
  expect(await color()).toBe('rgb(255, 255, 255)')
  await expect(page.getByText(/Click or press Space for the next color/)).toHaveCount(0)
  await box.click()
  await expect(box).toHaveAttribute('data-screen', 'Red')
  expect(await color()).toBe('rgb(255, 0, 0)')
  await page.keyboard.press('ArrowRight')
  expect(await color()).toBe('rgb(0, 255, 0)')
  await page.keyboard.press('ArrowLeft')
  await expect(box).toHaveAttribute('data-screen', 'Red')

  await page.keyboard.press('Escape')
  await expect(box).toHaveCount(0)
  await expect(start).toBeFocused()
  expect(await page.evaluate(() => document.fullscreenElement)).toBeNull()

  // The test ends by itself after the last color.
  await start.click()
  for (let i = 0; i < 6; i++) await page.keyboard.press('Enter')
  await expect(box).toHaveCount(0)
}
