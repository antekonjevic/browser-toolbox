// Browser steps for the HAR analyzer (run by tests/e2e/tools.spec.js).
import { SAMPLE_HAR } from './har-fixture.js'

export default async function harAnalyzer({ page, expect, expectAccessible }) {
  const shown = (id) => page.locator(`[data-output="${id}"]`)
  const choose = (name, text) =>
    page
      .locator('input[type="file"]')
      .setInputFiles({ name, mimeType: 'application/json', buffer: Buffer.from(text) })

  await choose('shop.har', JSON.stringify(SAMPLE_HAR))
  await expect(shown('name')).toHaveText('shop.har')
  await expect(shown('requests')).toHaveText('7')
  await expect(shown('transferred')).toHaveText('741.2 KB')
  await expect(shown('duration')).toHaveText('2.54 s')
  await expect(shown('failed')).toHaveText('2')
  await expect(shown('domains')).toHaveText('3')
  await expect(shown('loaded')).toHaveText('1.38 s')
  await expect(shown('note')).toContainText('2 of these requests carry cookies')
  await expect(shown('table-slowest').locator('tbody tr').first()).toContainText(
    'GET https://shop.example.com/api/products?page=1',
  )
  await expect(shown('table-failed').locator('tbody tr')).toHaveCount(2)
  await expect(shown('table-kinds').locator('tbody tr')).toHaveCount(6)
  await expectAccessible(page)

  await choose('notes.json', '{"notes": []}')
  await expect(page.locator('[data-tool-error]')).toHaveText(/no log\.entries list/)
  await expect(shown('requests')).toHaveCount(0)
}
