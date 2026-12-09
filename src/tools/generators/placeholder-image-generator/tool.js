import { escapeXml } from '#lib/markup/escape.js'
import { hexColor } from '#lib/markup/svg.js'

export const fields = [
  {
    id: 'width',
    type: 'number',
    label: 'Width in pixels',
    min: 1,
    max: 4000,
    integer: true,
    default: 600,
  },
  {
    id: 'height',
    type: 'number',
    label: 'Height in pixels',
    min: 1,
    max: 4000,
    integer: true,
    default: 400,
  },
  { id: 'background', type: 'color', label: 'Background', default: '#dee2e6' },
  { id: 'color', type: 'color', label: 'Text color', default: '#495057' },
  {
    id: 'text',
    type: 'text',
    label: 'Text',
    description: 'Leave empty to show the size.',
    default: '',
    placeholder: '600 × 400',
    wide: true,
  },
]

/** The image as SVG, with the text it shows. */
export function build({ width, height, background, color, text }) {
  const label = text.trim() || `${width} × ${height}`
  // As large as fits: a letter is about 0.6 of the font size wide.
  const fontSize = Math.max(
    1,
    Math.floor(Math.min(height * 0.5, (width * 0.6) / (label.length * 0.6))),
  )
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">` +
    `<rect width="${width}" height="${height}" fill="${hexColor(background, 'The background')}"/>` +
    `<text x="${width / 2}" y="${height / 2}" dy="0.35em" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="${fontSize}" fill="${hexColor(color, 'The text color')}">${escapeXml(label)}</text></svg>`
  return { svg, label, width, height }
}

export const examples = [
  {
    values: { width: 600, height: 400 },
    output: {
      svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400" width="600" height="400"><rect width="600" height="400" fill="#dee2e6"/><text x="300" y="200" dy="0.35em" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="66" fill="#495057">600 × 400</text></svg>',
      label: '600 × 400',
      width: 600,
      height: 400,
    },
  },
  {
    values: {
      width: 1200,
      height: 630,
      background: '#1c7ed6',
      color: 'fff',
      text: 'Hero image <1>',
    },
    output: {
      svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630"><rect width="1200" height="630" fill="#1c7ed6"/><text x="600" y="315" dy="0.35em" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="85" fill="#ffffff">Hero image &lt;1&gt;</text></svg>',
      label: 'Hero image <1>',
      width: 1200,
      height: 630,
    },
  },
  {
    values: { width: 3, height: 1 },
    output: {
      svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 1" width="3" height="1"><rect width="3" height="1" fill="#dee2e6"/><text x="1.5" y="0.5" dy="0.35em" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="1" fill="#495057">3 × 1</text></svg>',
      label: '3 × 1',
      width: 3,
      height: 1,
    },
  },
]

export const invalid = [{ values: { background: 'grey' } }, { values: { color: '' } }]
