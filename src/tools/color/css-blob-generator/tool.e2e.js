// Extra browser steps for the CSS blob generator (run by tests/e2e/tools.spec.js).
import { examples } from './tool.js'

export default async function cssBlob({ page, expect, expectAccessible }) {
  const css = page.getByRole('textbox', { name: 'CSS', exact: true })
  const frame = page.locator('iframe[data-output="preview"]')
  const shape = /border-radius: (\d+% ){3}\d+% \/ (\d+% ){3}\d+%;/
  // What is drawn at random has the right form from the start.
  await expect(css).toHaveValue(shape)
  await expect(frame).toHaveAttribute('sandbox', '')

  // The example fixes the randomness, so that it shows what it says.
  await page.getByRole('button', { name: 'Try this example' }).click()
  await expect(css).toHaveValue(examples[0].includes.text)
  await expect.poll(() => frame.getAttribute('srcdoc')).toContain(examples[0].includes.text)
  await expectAccessible(page)

  // Drawing again gives another shape, and the preview follows.
  await page.getByRole('button', { name: 'New shape' }).click()
  await expect(css).not.toHaveValue(examples[0].includes.text)
  await expect(css).toHaveValue(shape)
  const drawn = await css.inputValue()
  await expect.poll(() => frame.getAttribute('srcdoc')).toContain(drawn)
}
