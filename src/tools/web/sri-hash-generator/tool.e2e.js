// Browser steps for the SRI hash generator (run by tests/e2e/tools.spec.js).
import { createHash } from 'node:crypto'

const integrity = (algorithm, content) =>
  `${algorithm}-${createHash(algorithm).update(content).digest('base64')}`

export default async function sriHashGenerator({ page, expect, expectAccessible }) {
  const value = page.getByRole('textbox', { name: 'Integrity value', exact: true })
  const tag = page.getByRole('textbox', { name: 'Tag', exact: true })
  const script = "alert('Hello, world.');"

  await page.getByRole('textbox', { name: 'Or paste its content', exact: true }).fill(script)
  await expect(value).toHaveValue(
    'sha384-H8BRh8j48O9oYatfu5AZzq6A9RINhZO5H16dQZngK7T62em8MUt1FLm52t+eX6xO',
  )
  await expect(page.locator('[data-output="info"]')).toHaveText('Pasted text, 23 bytes')
  await expectAccessible(page)

  const sha512 = page
    .getByRole('radiogroup', { name: 'Hash' })
    .getByRole('radio', { name: 'SHA-512', exact: true })
  await page.locator(`label[for="${await sha512.getAttribute('id')}"]`).click()
  await expect(value).toHaveValue(integrity('sha512', script))

  // A file with Windows line ends and bytes that are not text: hashed as it is.
  const css = Buffer.concat([Buffer.from('body {\r\n  margin: 0;\r\n}\r\n'), Buffer.from([0xff])])
  await page.locator('input[type="file"]').setInputFiles({
    name: 'site.css',
    mimeType: 'text/css',
    buffer: css,
  })
  await expect(page.locator('[data-output="info"]')).toHaveText('site.css, 26 bytes')
  await expect(value).toHaveValue(integrity('sha512', css))
  await page
    .getByRole('textbox', { name: 'Address of the file, as the page loads it', exact: true })
    .fill('https://cdn.example.com/site.css')
  await expect(tag).toHaveValue(
    `<link rel="stylesheet" href="https://cdn.example.com/site.css" integrity="${integrity('sha512', css)}" crossorigin="anonymous">`,
  )
}
