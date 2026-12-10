// Browser steps for the wheel (run by tests/e2e/tools.spec.js).
export default async function spinTheWheel({ page, expect, expectAccessible }) {
  const entries = page.getByRole('textbox', { name: 'Entries (one per line)', exact: true })
  const spin = page.getByRole('button', { name: /^Spin/ })
  const winner = page.locator('[data-output="winner"]')
  const wheel = page.locator('[data-wheel]')
  // The name of the slice that is under the pointer, by where the slices are on the screen.
  const underPointer = () =>
    wheel.evaluate((group) => {
      group.ownerSVGElement.scrollIntoView({ block: 'center' })
      const box = group.ownerSVGElement.getBoundingClientRect()
      const x = box.left + box.width / 2
      const y = box.top + box.height * 0.2
      const slice = document.elementFromPoint(x, y).closest('[data-wheel] > g')
      return slice.querySelector('text').textContent
    })

  await expect(page.getByRole('img', { name: 'Wheel with 6 entries' })).toBeVisible()
  await expect(wheel.locator('text')).toHaveText([
    'Pizza',
    'Tacos',
    'Sushi',
    'Burgers',
    'Salad',
    'Pasta',
  ])
  await expectAccessible(page)

  // A real spin: the wheel turns for four seconds, then names what the pointer is on.
  await spin.click()
  await expect(spin).toBeDisabled()
  await expect(winner).toHaveCount(0)
  await expect(winner).toBeVisible({ timeout: 8000 })
  await expect(winner).toHaveText(await underPointer())
  await expectAccessible(page)

  // Without motion the result is there at once. Winners leave the wheel one by one.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await entries.fill('Ann\nBen\nCy\nDee')
  await page.getByRole('switch', { name: 'Take the winner off the wheel after each spin' }).click({
    force: true,
  })
  const left = ['Ann', 'Ben', 'Cy', 'Dee']
  while (left.length > 0) {
    await expect(page.getByRole('img', { name: /^Wheel with/ })).toHaveAccessibleName(
      `Wheel with ${left.length} ${left.length === 1 ? 'entry' : 'entries'}`,
    )
    await spin.click()
    await expect(entries).not.toHaveValue(left.join('\n'))
    const name = await winner.textContent()
    expect(left).toContain(name)
    left.splice(left.indexOf(name), 1)
    await expect(entries).toHaveValue(left.join('\n'))
  }
  await expect(page.locator('[data-tool-error]')).toHaveText(
    'Add at least one entry, one per line.',
  )
  await expect(spin).toBeDisabled()
}
