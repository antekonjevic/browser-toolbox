// Barcodes as SVG. One module is one unit wide; the image scales to any size.
import { escapeXml } from '#lib/markup/escape.js'

const FONT = 'font-family="Helvetica, Arial, sans-serif"'

/** One <rect> for each run of bars in a string of modules. */
function bars(modules, x, y, height) {
  let rects = ''
  for (const run of modules.matchAll(/1+/g)) {
    rects += `<rect x="${x + run.index}" y="${y}" width="${run[0].length}" height="${height}"/>`
  }
  return rects
}

function svg(width, height, content) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width * 2}" height="${height * 2}"><rect width="${width}" height="${height}" fill="#fff"/><g fill="#000">${content}</g></svg>`
}

/**
 * A one-row barcode (Code 128, Code 39) with the quiet zone it needs on both
 * sides, and optionally the text under the bars.
 */
export function linearBarcodeSvg(modules, { text = '', height = 50 } = {}) {
  const quiet = 10
  const width = modules.length + quiet * 2
  const label = text
    ? `<text x="${width / 2}" y="${height + 17}" font-size="12" text-anchor="middle" ${FONT}>${escapeXml(text)}</text>`
    : ''
  return svg(width, height + (text ? 26 : 10), bars(modules, quiet, 5, height) + label)
}

/**
 * An EAN-13 or UPC-A as it is printed: the guard bars reach down between the
 * digits. `groups` places the digits: [left of the bars, under the left half,
 * under the right half, right of the bars].
 */
export function retailBarcodeSvg(modules, groups) {
  const [before, left, right, after] = groups
  const quiet = 11
  const height = 60
  const guard = 5
  const width = modules.length + quiet * 2
  // Module ranges that are guards: the start, centre and end patterns. A UPC-A
  // also draws its first and last digit at full height.
  const edge = before !== '' && after !== '' ? 10 : 3
  const isGuard = (i) => i < edge || (i >= 45 && i < 50) || i >= modules.length - edge
  const tall = Array.from(modules, (bit, i) => (isGuard(i) ? bit : '0')).join('')
  const short = Array.from(modules, (bit, i) => (isGuard(i) ? '0' : bit)).join('')
  const label = (text, x, anchor = 'middle') =>
    text
      ? `<text x="${x}" y="${height + 13}" font-size="10" text-anchor="${anchor}" ${FONT}>${text}</text>`
      : ''
  return svg(
    width,
    height + 20,
    bars(tall, quiet, 5, height + guard) +
      bars(short, quiet, 5, height) +
      label(before, quiet - 3, 'end') +
      label(left, quiet + (edge + 45) / 2) +
      label(right, quiet + (50 + modules.length - edge) / 2) +
      label(after, quiet + modules.length + 3, 'start'),
  )
}
