// Extra browser steps for the cubic-bezier editor (run by tests/e2e/tools.spec.js).
export default async function cubicBezier({ page, expect, expectAccessible }) {
  const numbers = page.getByRole('textbox', { name: 'Curve (x1, y1, x2, y2)' })
  const css = page.getByRole('textbox', { name: 'CSS', exact: true })
  const name = page.locator('[data-output="name"]')
  await expect(numbers).toHaveValue('0.25, 0.1, 0.25, 1')
  await expect(name).toHaveText('ease')

  await page.getByRole('button', { name: 'Try this example' }).click()
  await expect(numbers).toHaveValue('0.42, 0, 0.58, 1')
  await expect(name).toHaveText('ease-in-out')
  await expect(css).toHaveValue(/animation-timing-function: cubic-bezier\(0\.42, 0, 0\.58, 1\);/)
  const frame = page.locator('iframe[data-output="preview"]')
  await expect(frame).toHaveAttribute('sandbox', '')
  await expect
    .poll(() => frame.getAttribute('srcdoc'))
    .toContain('transition-timing-function: cubic-bezier(0.42, 0, 0.58, 1);')
  await expectAccessible(page)

  // A named curve is one click away.
  await page.getByRole('button', { name: 'Overshoot' }).click()
  await expect(numbers).toHaveValue('0.34, 1.56, 0.64, 1')
  await expect(name).toHaveText('It has no name.')
  await page.getByRole('button', { name: 'linear', exact: true }).click()
  await expect(numbers).toHaveValue('0, 0, 1, 1')

  // Dragging a handle moves that end of the curve and nothing else. The
  // drawing shows 360 units on 260 pixels; the square of the curve is 200 units.
  const drawing = page.locator('svg[data-output="curve"]')
  // The example's button is far down the page; the whole drawing must be in view to drag in.
  await page.evaluate(() => window.scrollTo(0, 0))
  const box = await drawing.boundingBox()
  const pixel = (x, y) => ({
    x: box.x + ((80 + x * 200) / 360) * box.width,
    y: box.y + ((80 + (1 - y) * 200) / 360) * box.height,
  })
  const drag = async (from, to) => {
    await page.mouse.move(from.x, from.y)
    await page.mouse.down()
    await page.mouse.move(to.x, to.y, { steps: 4 })
    await page.mouse.up()
  }
  await drag(pixel(0, 0), pixel(0.5, 0.25))
  await expect(numbers).toHaveValue(/^0\.5, 0\.2[45], 1, 1$/)
  await drag(pixel(1, 1), pixel(0.2, 1.3))
  await expect(numbers).toHaveValue(/^0\.5, 0\.2[45], 0\.2, 1\.[23]\d?$/)
  // A handle cannot leave the time from start to end.
  await drag(pixel(0.2, 1.3), { x: box.x - 40, y: pixel(0, 0.5).y })
  await expect(numbers).toHaveValue(/^0\.5, 0\.2[45], 0, 0\.[45]\d?$/)

  // Numbers that are no curve are refused, and the last good preview goes.
  await numbers.fill('1.5, 0, 0.5, 1')
  await expect(page.locator('[data-tool-error]')).toContainText('must be from 0 to 1')
  await expect(frame).toHaveCount(0)
  await numbers.fill('cubic-bezier(.2 .8 .2 1)')
  await expect(css).toHaveValue(/cubic-bezier\(0\.2, 0\.8, 0\.2, 1\)/)
}
