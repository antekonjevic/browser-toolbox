// Browser steps for the file hash generator (run by tests/e2e/tools.spec.js).
import { createHash } from 'node:crypto'

const TEXT = 'The quick brown fox jumps over the lazy dog'

export default async function fileHashGenerator({ page, expect, expectAccessible }) {
  const choose = (name, buffer) =>
    page.locator('input[type="file"]').setInputFiles({ name, mimeType: '', buffer })
  const hash = (name) => page.getByRole('textbox', { name, exact: true })
  const chip = async (name) => {
    const box = page
      .getByRole('group', { name: 'Hashes' })
      .getByRole('checkbox', { name, exact: true })
    // Mantine keeps the checkbox out of view; people click its label.
    await page.locator(`label[for="${await box.getAttribute('id')}"]`).click()
  }

  await choose('fox.txt', Buffer.from(TEXT))
  await expect(page.locator('[data-output="name"]')).toHaveText('fox.txt (43 bytes)')
  await expect(hash('MD5')).toHaveValue('9e107d9d372bb6826bd81d3542a419d6')
  await expect(hash('SHA-1')).toHaveValue('2fd4e1c67a2d28fced849ee1bb76e7391b93eb12')
  await expect(hash('SHA-256')).toHaveValue(
    'd7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb762d02d0bf37c9e592',
  )
  await expectAccessible(page)

  // A file of several pieces, checked against the hashes Node makes of it.
  const large = Buffer.alloc(9 * 1024 * 1024 + 123)
  for (let at = 0; at < large.length; at += 4096) large.writeUInt32LE((at * 2654435761) >>> 0, at)
  await chip('SHA-512')
  await chip('CRC-32')
  await choose('large.bin', large)
  for (const [name, algorithm] of [
    ['MD5', 'md5'],
    ['SHA-1', 'sha1'],
    ['SHA-256', 'sha256'],
    ['SHA-512', 'sha512'],
  ]) {
    await expect(hash(name)).toHaveValue(createHash(algorithm).update(large).digest('hex'), {
      timeout: 30000,
    })
  }
  await expect(hash('CRC-32')).toHaveValue(/^[0-9a-f]{8}$/)

  const verdict = page.locator('[data-output="verdict"]')
  const expected = page.getByRole('textbox', { name: /^Expected hash/ })
  await expected.fill(createHash('sha256').update(large).digest('hex').toUpperCase())
  await expect(verdict).toHaveText('Match: this is the SHA-256 hash of the file.')
  await expected.fill('d7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb762d02d0bf37c9e592')
  await expect(verdict).toHaveText('No match: the SHA-256 hash of the file is a different one.')
  await expectAccessible(page)
}
