// Extra browser steps for the graph paper generator (run by tests/e2e/tools.spec.js).
export default async function graphPaper({ page, expect, expectAccessible }) {
  const sheet = page.getByRole('region', { name: 'Graph paper' })
  const image = sheet.getByRole('img')
  await expect(image).toHaveAttribute('alt', 'Graph paper: Squares of 5 mm on A4, portrait')
  // The browser reads the size in millimetres: 190 by 276 is 718 by 1043 pixels.
  await expect.poll(() => image.evaluate((img) => img.naturalWidth)).toBe(718)
  await expectAccessible(page)

  const pages = async () =>
    (await page.pdf({ preferCSSPageSize: true })).toString('latin1').match(/\/Type\s*\/Page\b/g)
      .length

  // On paper there is the sheet and nothing else, on one page.
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('[data-print-root] img')).toBeVisible()
  await expect(page.getByRole('heading', { level: 1 })).toBeHidden()
  await expect(page.getByRole('button', { name: 'Print or save as PDF' })).toBeHidden()
  expect(await pages()).toBe(1)
  await page.emulateMedia({ media: 'screen' })

  for (const [pattern, paper] of [
    ['Isometric', 'US Letter'],
    ['Dots', 'A3'],
    ['Lines', 'A5'],
  ]) {
    await page.getByRole('radiogroup', { name: 'Pattern' }).getByText(pattern).click()
    await page.getByRole('combobox', { name: 'Paper' }).selectOption({ label: paper })
    await page.getByRole('radiogroup', { name: 'Orientation' }).getByText('Landscape').click()
    await expect(image).toHaveAttribute(
      'alt',
      new RegExp(`^Graph paper: ${pattern} .* on ${paper}, landscape$`),
    )
    await page.emulateMedia({ media: 'print' })
    expect(await pages(), `${pattern} on ${paper}`).toBe(1)
    await page.emulateMedia({ media: 'screen' })
    await page.getByRole('radiogroup', { name: 'Orientation' }).getByText('Portrait').click()
  }

  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download SVG' }).click()
  expect((await download).suggestedFilename()).toBe('graph-paper-lines-5mm.svg')
}
