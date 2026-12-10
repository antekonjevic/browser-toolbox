// Browser steps for the mouse test (run by tests/e2e/tools.spec.js).
export default async function mouseTest({ page, expect, expectAccessible }) {
  const area = page.locator('[data-capture]')
  const shown = (id) => page.locator(`[data-output="${id}"]`)
  const mark = (id) => page.locator(`[data-button="${id}"]`)

  await area.scrollIntoViewIfNeeded()
  const box = await area.boundingBox()
  await page.mouse.move(box.x + box.width / 2, box.y + 20)
  await expect(shown('pointer')).toHaveText('Mouse')

  // A button is marked while it is down, and stays marked once it is up.
  await page.mouse.down()
  await expect(mark('left')).toHaveAttribute('data-state', 'held')
  await page.mouse.up()
  await expect(mark('left')).toHaveAttribute('data-state', 'seen')
  // A double click as a hand makes it: a tenth of a second between the two,
  // and as long after the press before. Faster, the tool takes it for a worn switch.
  await page.waitForTimeout(100)
  await page.mouse.click(box.x + box.width / 2, box.y + 20)
  await page.waitForTimeout(100)
  await page.mouse.click(box.x + box.width / 2, box.y + 20)
  await expect(shown('left')).toHaveText('3')
  await expect(shown('doubles')).not.toHaveText('0')
  await expect(shown('fastest')).toHaveText(/^\d+ ms$/)

  // The right button opens no menu, and a button let go outside the box is let go.
  await page.mouse.down({ button: 'right' })
  await page.mouse.move(box.x + box.width / 2, box.y - 40)
  await page.mouse.up({ button: 'right' })
  await expect(mark('right')).toHaveAttribute('data-state', 'seen')
  await page.mouse.move(box.x + box.width / 2, box.y + 20)
  await page.mouse.click(box.x + box.width / 2, box.y + 20, { button: 'middle' })
  await expect(shown('middle')).toHaveText('1')

  // The wheel is counted, and does not scroll the page.
  const before = await page.evaluate(() => window.scrollY)
  await page.mouse.wheel(0, 120)
  await page.mouse.wheel(0, 120)
  await page.mouse.wheel(0, -120)
  await page.mouse.wheel(60, 0)
  await expect(shown('down')).toHaveText('2')
  await expect(shown('up')).toHaveText('1')
  await expect(shown('sideways')).toHaveText('1')
  expect(await page.evaluate(() => window.scrollY)).toBe(before)
  await expect(shown('verdict')).toHaveText('The three buttons and the wheel have all answered.')
  await expectAccessible(page)

  await page.getByRole('button', { name: 'Start again' }).click()
  await expect(shown('left')).toHaveText('0')
  await expect(mark('left')).toHaveAttribute('data-state', 'new')
}
