import { describe, expect, it } from 'vitest'
import { formatOutput, imageToDataUri, MAX_SIZE } from './tool.js'

// A 3 × 2 orange PNG, written by hand with Python's zlib.
const PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAMAAAACCAIAAAASFvFNAAAAEElEQVR42mN4EckDQQxwFgBTSAfP83pkoQAAAABJRU5ErkJggg=='
const png = new File([Uint8Array.from(atob(PNG_BASE64), (c) => c.charCodeAt(0))], 'dot.png', {
  type: 'image/png',
})
const URI = `data:image/png;base64,${PNG_BASE64}`

describe('imageToDataUri', () => {
  it('reads an image', async () => {
    expect(await imageToDataUri(png)).toBe(URI)
  })

  it('keeps the type of SVG images', async () => {
    const svg = new File(['<svg/>'], 'a.svg', { type: 'image/svg+xml' })
    expect(await imageToDataUri(svg)).toBe('data:image/svg+xml;base64,PHN2Zy8+')
  })

  it.each([
    [
      new File(['%PDF'], 'a.pdf', { type: 'application/pdf' }),
      /not an image \(its type is application\/pdf\)/,
    ],
    [new File(['?'], 'a', { type: '' }), /^This file is not an image\. Choose/],
    [
      new File([new Uint8Array(MAX_SIZE + 600 * 1024)], 'big.png', { type: 'image/png' }),
      /is 5.6 MB; the limit is 5 MB/,
    ],
  ])('refuses %#', async (file, message) => {
    await expect(imageToDataUri(file)).rejects.toThrow(message)
  })
})

describe('formatOutput', () => {
  it.each([
    ['uri', URI],
    ['base64', PNG_BASE64],
    ['css', `background-image: url("${URI}");`],
    ['html', `<img src="${URI}" alt="dot">`],
    ['markdown', `![dot](${URI})`],
  ])('%s', (format, output) => {
    expect(formatOutput(URI, format, 'dot.png')).toBe(output)
  })

  it('escapes the alt text', () => {
    expect(formatOutput('data:,', 'html', 'a "b" & c.png')).toBe(
      '<img src="data:," alt="a &quot;b&quot; &amp; c">',
    )
    expect(formatOutput('data:,', 'markdown', 'a [b].png')).toBe('![a \\[b\\]](data:,)')
  })
})
