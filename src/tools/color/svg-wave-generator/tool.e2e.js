// Extra browser steps for the SVG wave generator (run by tests/e2e/tools.spec.js).
import { examples } from './tool.js'

export default async function svgwave({ page, expect, expectAccessible }) {
  const code = page.getByRole('textbox', { name: 'SVG code' })
  const image = page.locator('img[data-output="image"]')
  // What is drawn at random has the right form from the start.
  await expect(code).toHaveValue(
    /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 \d+ \d+"/,
  )

  // The example fixes the randomness, so that it shows what it says.
  await page.getByRole('button', { name: 'Try this example' }).click()
  await expect(code).toHaveValue(examples[0].output.text)
  await expect
    .poll(() => image.evaluate((img) => img.naturalWidth))
    .toBe(examples[0].output.width ?? examples[0].output.size)
  await expectAccessible(page)

  // Drawing again gives another shape of the same kind.
  await page.getByRole('button', { name: 'New waves' }).click()
  await expect(code).not.toHaveValue(examples[0].output.text)
  await expect(code).toHaveValue(
    /^<svg [^>]+><path fill="#[0-9a-f]{6}" d="M[-\d. ]+( C[-\d. ]+)+ [LZ][^"]*"\/><\/svg>$/,
  )

  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download SVG' }).click()
  expect((await download).suggestedFilename()).toBe('wave.svg')
}
