// Browser steps for the emoji picker (run by tests/e2e/tools.spec.js).
export default async function emojiPicker({ page, expect, expectAccessible }) {
  const grid = page.getByRole('group', { name: 'Emoji' })
  const shown = (id) => page.locator(`[data-output="${id}"]`)
  const picked = page.getByRole('textbox', { name: 'Picked' })
  const search = page.getByRole('textbox', { name: 'Search' })

  await expect(grid.getByRole('button')).toHaveCount(1923)
  await expect(shown('count')).toContainText('1,923 emoji')

  // The grid scrolls inside its own box, and the page never sideways.
  const sizes = await page.evaluate(() => ({
    page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    grid: document.querySelector('[role="group"][aria-label="Emoji"]').clientHeight,
  }))
  expect(sizes.page).toBeLessThanOrEqual(0)
  expect(sizes.grid).toBeLessThan(400)

  // The arrow keys move through the rows.
  const first = grid.getByRole('button').first()
  await first.focus()
  await page.keyboard.press('ArrowRight')
  await expect(grid.getByRole('button').nth(1)).toBeFocused()
  await page.keyboard.press('ArrowDown')
  const below = await page.evaluate(() => {
    const buttons = [...document.querySelectorAll('[role="group"][aria-label="Emoji"] button')]
    const focused = document.activeElement
    return {
      index: buttons.indexOf(focused),
      sameColumn: focused.offsetLeft === buttons[1].offsetLeft,
      nextRow: focused.offsetTop > buttons[1].offsetTop,
    }
  })
  expect(below.index).toBeGreaterThan(1)
  expect(below.sameColumn).toBe(true)
  expect(below.nextRow).toBe(true)
  await page.keyboard.press('Home')
  await expect(first).toBeFocused()

  await search.fill('thumbs up')
  await expect(grid.getByRole('button')).toHaveCount(1)
  await page.getByRole('combobox', { name: 'Skin tone' }).selectOption('3')
  await grid.getByRole('button', { name: 'thumbs up' }).click()
  await expect(picked).toHaveValue('\u{1f44d}\u{1f3fd}')
  await expect(shown('name')).toHaveText('thumbs up: medium skin tone')
  await expect(shown('codePoints')).toHaveText('U+1F44D U+1F3FD')
  await expect(shown('js')).toHaveText('\\u{1F44D}\\u{1F3FD}')

  await search.fill('croat')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await expect(grid.getByRole('button', { name: 'flag: Croatia' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(picked).toHaveValue('\u{1f44d}\u{1f3fd}\u{1f1ed}\u{1f1f7}')
  await expectAccessible(page)

  await page.getByRole('button', { name: 'Remove the last' }).click()
  await expect(picked).toHaveValue('\u{1f44d}\u{1f3fd}')
  await search.fill('zzzz')
  await expect(grid).toHaveCount(0)
  await expect(shown('count')).toHaveText('0 of 1,923 emoji')
}
