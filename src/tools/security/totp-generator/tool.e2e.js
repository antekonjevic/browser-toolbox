// Browser steps for the TOTP generator (run by tests/e2e/tools.spec.js).
import { hotp, readSecret, timeStep } from '#lib/crypto/otp.js'

const SECRET = 'JBSWY3DPEHPK3PXP'

/** The codes around this moment: the page and the test do not look at the clock at the same instant. */
async function codesNow(options) {
  const { counter } = timeStep(Date.now(), options.period)
  return Promise.all(
    [counter - 1, counter, counter + 1].map((step) => hotp(readSecret(SECRET), step, options)),
  )
}

export default async function totpGenerator({ page, expect, expectAccessible }) {
  const shown = (id) => page.locator(`[data-output="${id}"]`)
  const secret = page.getByRole('textbox', { name: /^Secret key/ })

  await expect(shown('code')).toHaveText('—')
  await secret.fill('jbsw y3dp ehpk 3pxp')
  await expect(shown('code')).toHaveText(/^\d{6}$/)
  expect(await codesNow({ digits: 6, period: 30, hash: 'SHA1' })).toContain(
    await shown('code').textContent(),
  )
  await expect(shown('next')).toHaveText(/^\d{6}$/)
  await expect(shown('left')).toHaveText(/^\d{1,2} seconds?$/)
  await expect(shown('settings')).toHaveText('6 digits, SHA-1, a new code every 30 seconds')
  // The clock runs: the time that is left changes.
  const left = await shown('left').textContent()
  await expect(shown('left')).not.toHaveText(left, { timeout: 3000 })
  await expectAccessible(page)

  const eight = page.getByRole('radiogroup', { name: 'Digits' }).getByRole('radio', { name: '8' })
  await page.locator(`label[for="${await eight.getAttribute('id')}"]`).click()
  await expect(shown('code')).toHaveText(/^\d{8}$/)

  // A link overrules the form in what it states.
  await secret.fill(
    `otpauth://totp/Example:alice@example.com?secret=${SECRET}&issuer=Example&period=60&digits=7&algorithm=SHA256`,
  )
  await expect(shown('settings')).toHaveText(
    '7 digits, SHA-256, a new code every 60 seconds (from the link for Example:alice@example.com)',
  )
  await expect(shown('code')).toHaveText(/^\d{7}$/)
  expect(await codesNow({ digits: 7, period: 60, hash: 'SHA256' })).toContain(
    await shown('code').textContent(),
  )

  await secret.fill('not a secret!')
  await expect(page.getByText(/The secret is not valid Base32/)).toBeVisible()
  await expect(shown('code')).toHaveText('—')
}
