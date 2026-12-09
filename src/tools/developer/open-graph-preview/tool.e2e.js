// Browser steps for the Open Graph preview (run by tests/e2e/tools.spec.js).
import { crc32, deflateSync } from 'node:zlib'

/** A black PNG of the given size. */
function png(width, height) {
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data])
    const start = Buffer.alloc(4)
    start.writeUInt32BE(data.length)
    const end = Buffer.alloc(4)
    end.writeUInt32BE(crc32(body))
    return Buffer.concat([start, body, end])
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  // 8 bits a channel, RGB.
  header.set([8, 2, 0, 0, 0], 8)
  // Every row: a filter byte, then three bytes a pixel.
  const rows = Buffer.alloc(height * (1 + width * 3))
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(rows)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

export default async function openGraphPreview({ page, expect, expectAccessible }) {
  const html = page.getByRole('textbox', {
    name: 'HTML of the page, or only its <head>',
    exact: true,
  })
  const shown = (id) => page.locator(`[data-output="${id}"]`)

  await html.fill(
    [
      '<title>Leather Bags | Example Shop</title>',
      '<meta property="og:title" content="Handmade Leather Bags &amp; Wallets">',
      '<meta property="og:description" content="Cut and sewn by hand.">',
      '<meta property="og:url" content="https://www.example.com/bags">',
      '<meta property="og:image" content="https://www.example.com/img/bags.jpg">',
    ].join('\n'),
  )
  const card = shown('card')
  await expect(card.locator('[data-output="title"]')).toHaveText('Handmade Leather Bags & Wallets')
  await expect(card.locator('[data-output="description"]')).toHaveText('Cut and sewn by hand.')
  await expect(card.locator('[data-output="site"]')).toHaveText('example.com')
  // The address of the picture is shown; the picture itself is never asked for.
  await expect(card.locator('[data-output="image"]')).toHaveText(
    'https://www.example.com/img/bags.jpg',
  )
  await expect(page.locator('[data-tool-area] img')).toHaveCount(0)
  await expect(shown('problems')).toHaveText(/twitter:card is missing/)
  await expect(shown('tags').locator('tbody tr')).toHaveCount(5)
  await expectAccessible(page)

  // The picture's own file, chosen by hand, is shown cut to each card and measured.
  const file = page.locator('input[type="file"]')
  await file.setInputFiles({ name: 'bags.png', mimeType: 'image/png', buffer: png(1200, 400) })
  await expect(page.locator('[data-tool-area] img')).toHaveCount(2)
  await expect(shown('picture')).toContainText('bags.png: 1200 × 400 pixels')
  await expect(shown('picture')).toContainText('about 36% of its width is cut off')
  // The large card keeps its shape whatever the picture's own.
  const frame = await card.locator('[data-output="image"]').boundingBox()
  expect(frame.width / frame.height).toBeCloseTo(1.91, 1)
  await expectAccessible(page)
  await file.setInputFiles({ name: 'bags.png', mimeType: 'image/png', buffer: png(1200, 630) })
  await expect(shown('picture')).toContainText('Its size and shape are what the cards ask for.')
  await file.setInputFiles({ name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.from('x') })
  await expect(page.locator('[data-tool-error]')).toHaveText('a.txt is not a picture.')
  await expect(page.locator('[data-tool-area] img')).toHaveCount(0)

  await html.fill('<p>No tags here</p>')
  await expect(page.locator('[data-tool-error]')).toHaveText(/No title, description, Open Graph/)

  await page.getByRole('button', { name: 'Try this example' }).click()
  await expect(page.getByText('Nothing is missing')).toBeVisible()
  await expect(shown('x').locator('[data-output="title"]')).toHaveText(
    'Handmade Leather Bags & Wallets',
  )
  await expectAccessible(page)
}
