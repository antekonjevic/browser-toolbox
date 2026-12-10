// Browser steps for the maze generator (run by tests/e2e/tools.spec.js).
export default async function mazeGenerator({ page, expect, expectAccessible }) {
  const image = page.getByRole('region', { name: 'Maze' }).getByRole('img')
  const field = (name) => page.getByRole('textbox', { name, exact: true })
  const drawn = () => image.evaluate((img) => decodeURIComponent(img.src))
  await expect(image).toHaveAttribute('alt', 'Maze of 20 by 14 cells')
  await expect.poll(() => image.evaluate((img) => img.naturalWidth)).toBe(420)
  await expectAccessible(page)

  // The solution is drawn into the same maze; a new maze is another one.
  const plain = await drawn()
  await page.getByRole('switch', { name: 'Show the solution' }).click({ force: true })
  await expect(image).toHaveAttribute('alt', /with the way through drawn in$/)
  expect((await drawn()).replace(/<path [^>]*#d6336c[^>]*>/, '')).toBe(plain)
  await page.getByRole('button', { name: 'New maze' }).click()
  await expect
    .poll(async () => (await drawn()).replace(/<path [^>]*#d6336c[^>]*>/, ''))
    .not.toBe(plain)

  // On paper there is the maze alone, on one page, whatever its shape.
  const pages = async () =>
    (await page.pdf({ preferCSSPageSize: true })).toString('latin1').match(/\/Type\s*\/Page\b/g)
      .length
  for (const [columns, rows] of [
    [20, 14],
    [60, 60],
    [4, 60],
    [60, 3],
  ]) {
    await field('Columns').fill(String(columns))
    await field('Rows').fill(String(rows))
    await expect(image).toHaveAttribute('alt', new RegExp(`^Maze of ${columns} by ${rows} cells`))
    await page.emulateMedia({ media: 'print' })
    await expect(page.locator('[data-print-root] img')).toBeVisible()
    await expect(page.getByRole('heading', { level: 1 })).toBeHidden()
    expect(await pages(), `${columns} by ${rows}`).toBe(1)
    await page.emulateMedia({ media: 'screen' })
  }

  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download SVG' }).click()
  expect((await download).suggestedFilename()).toBe('maze-60x3-solved.svg')
}
