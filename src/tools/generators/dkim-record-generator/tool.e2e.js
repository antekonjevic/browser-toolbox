// Extra browser steps for the DKIM record generator (run by tests/e2e/tools.spec.js).
export default async function dkimRecordGenerator({ page, expect, expectAccessible }) {
  const generate = page.getByRole('button', { name: /Generate (a new )?key pair/ })
  await expect(generate).toBeDisabled()
  await page.getByRole('textbox', { name: 'Domain' }).fill('example.com')
  await page.getByRole('textbox', { name: 'Selector' }).fill('s2026')
  await generate.click()

  const value = page.getByRole('textbox', { name: 'Value of the TXT record' })
  await expect(page.getByRole('textbox', { name: 'Name of the TXT record' })).toHaveValue(
    's2026._domainkey.example.com',
  )
  // A 2048-bit key: 392 characters of Base64 after the tags.
  await expect(value).toHaveValue(
    /^v=DKIM1; k=rsa; p=MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA[A-Za-z0-9+/]{342}IDAQAB$/,
  )
  await expect(page.getByRole('textbox', { name: /Value in quoted parts/ })).toHaveValue(
    /^"v=DKIM1; k=rsa; p=[A-Za-z0-9+/]{237}" "[A-Za-z0-9+/]{155}"$/,
  )
  await expectAccessible(page)

  // The private key belongs to the public key in the record.
  const record = await value.inputValue()
  const pem = await page.getByRole('textbox', { name: /Private key/ }).inputValue()
  const belongs = await page.evaluate(
    async ([publicKey, privateKey]) => {
      const bytes = (base64) => Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
      const algorithm = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }
      const body = privateKey.replace(/-----[A-Z ]+-----|\s/g, '')
      const signing = await crypto.subtle.importKey('pkcs8', bytes(body), algorithm, false, [
        'sign',
      ])
      const checking = await crypto.subtle.importKey('spki', bytes(publicKey), algorithm, false, [
        'verify',
      ])
      const message = new TextEncoder().encode('hello')
      return crypto.subtle.verify(
        algorithm,
        checking,
        await crypto.subtle.sign(algorithm, signing, message),
        message,
      )
    },
    [record.split('p=')[1], pem],
  )
  expect(belongs).toBe(true)

  await generate.click()
  await expect(value).not.toHaveValue(record)

  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download private key' }).click()
  expect((await download).suggestedFilename()).toBe('s2026._domainkey.example.com.private.pem')
}
