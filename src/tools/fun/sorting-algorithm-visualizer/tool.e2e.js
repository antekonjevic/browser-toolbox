// Browser steps for the sorting visualizer (run by tests/e2e/tools.spec.js).
export default async function sortingAlgorithmVisualizer({ page, expect, expectAccessible }) {
  const bars = page.locator('[data-output="bars"] > div')
  const row = () => bars.evaluateAll((all) => all.map((bar) => Number(bar.dataset.value)))
  const counts = page.locator('[data-output="counts"]')
  const status = page.locator('[data-output="status"]')
  const button = (name) => page.getByRole('button', { name, exact: true })
  const sorted = (count) => Array.from({ length: count }, (_, i) => i + 1)
  const ascending = (values) => values.toSorted((a, b) => a - b)

  await expect(bars).toHaveCount(30)
  const start = await row()
  expect(ascending(start)).toEqual(sorted(30))
  expect(start).not.toEqual(sorted(30))
  await expectAccessible(page)

  // One step at a time: bubble sort compares the first two bars.
  await button('Step').click()
  await expect(status).toHaveText('Compared positions 1 and 2.')
  await expect(counts).toHaveText(/^Step 1 of \d+ · 1 comparisons · 0 writes$/)
  // The bars are as tall as their values.
  const heights = await bars.evaluateAll((all) =>
    all.map((bar) => bar.getBoundingClientRect().height),
  )
  const tallest = heights[start.indexOf(30)]
  expect(heights[start.indexOf(15)] / tallest).toBeCloseTo(0.5, 1)

  await button('Back to the start').click()

  // Every algorithm sorts the row, at full speed.
  await page.getByRole('slider', { name: 'Speed' }).press('End')
  await expect(page.getByText('320 steps a second')).toBeVisible()
  for (const name of ['Bubble', 'Insertion', 'Selection', 'Merge', 'Quick', 'Heap']) {
    await page.getByRole('combobox', { name: 'Algorithm' }).selectOption({ label: `${name} sort` })
    await expect(counts).toHaveText(/^Step 0 of /)
    await button('Play').click()
    await expect(status).toHaveText(/^Sorted with \d+ comparisons and \d+ writes\.$/, {
      timeout: 15_000,
    })
    expect(await row(), name).toEqual(sorted(30))
    await expect(page.getByRole('img', { name: '30 bars, sorted' })).toBeVisible()
    await button('Back to the start').click()
    expect(await row(), name).toEqual(start)
  }
  await expectAccessible(page)

  // Another order, another size, other values.
  await page.getByRole('radiogroup', { name: 'Starting order' }).getByText('Reversed').click()
  await expect.poll(row).toEqual(sorted(30).reverse())
  await page.getByRole('slider', { name: 'Number of bars' }).press('End')
  await expect(bars).toHaveCount(100)
  await page.getByRole('radiogroup', { name: 'Starting order' }).getByText('Random').click()
  await expect.poll(async () => ascending(await row())).toEqual(sorted(100))
  const before = await row()
  await button('New values').click()
  await expect.poll(row).not.toEqual(before)

  // A phone: a hundred bars stay inside the screen.
  await page.setViewportSize({ width: 320, height: 700 })
  // (The site's menu slides away first, so the width is asked for until it has settled.)
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
    .toBeLessThanOrEqual(320)
}
