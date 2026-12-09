import { characters, FAVICON_SHAPES, faviconLink, faviconSvg } from '#lib/markup/favicon.js'
import { hexColor } from '#lib/markup/svg.js'
import { ToolError } from '#toolkit/tool-error.js'

const FONTS = {
  sans: 'Helvetica, Arial, sans-serif',
  serif: "Georgia, 'Times New Roman', serif",
  mono: "Menlo, Consolas, 'Courier New', monospace",
}
// Font size by the number of characters, so that three still fit.
const FONT_SIZES = [0, 42, 30, 21]

export const fields = [
  {
    id: 'letters',
    type: 'text',
    label: 'Letters',
    description: 'One to three characters.',
    default: 'A',
    required: true,
  },
  { id: 'shape', type: 'segmented', label: 'Shape', data: FAVICON_SHAPES, default: 'rounded' },
  { id: 'background', type: 'color', label: 'Background', default: '#1c7ed6' },
  { id: 'color', type: 'color', label: 'Letter color', default: '#ffffff' },
  {
    id: 'font',
    type: 'select',
    label: 'Font',
    data: [
      { value: 'sans', label: 'Sans-serif' },
      { value: 'serif', label: 'Serif' },
      { value: 'mono', label: 'Monospace' },
    ],
    default: 'sans',
  },
  { id: 'bold', type: 'switch', label: 'Bold', default: true },
]

/** The icon as SVG, and the tag that puts it on a page. */
export function build({ letters, shape, background, color, font, bold }) {
  const text = letters.trim()
  const count = characters(text).length
  if (count > 3) throw new ToolError('A favicon has room for three characters at most.')
  const style = `font-family="${FONTS[font]}"${bold ? ' font-weight="700"' : ''} fill="${hexColor(color, 'The letter color')}"`
  const svg = faviconSvg({
    text,
    fontSize: FONT_SIZES[count],
    style,
    background: hexColor(background, 'The background'),
    shape,
  })
  return { svg, link: faviconLink(svg) }
}

export const examples = [
  {
    values: { letters: 'B', background: '#0b7285' },
    output: {
      svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"><rect width="64" height="64" rx="14" fill="#0b7285"/><text x="32" y="32" dy="0.35em" text-anchor="middle" font-size="42" font-family="Helvetica, Arial, sans-serif" font-weight="700" fill="#ffffff">B</text></svg>',
      link: '<link rel="icon" href="data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2064%2064%22%20width%3D%2264%22%20height%3D%2264%22%3E%3Crect%20width%3D%2264%22%20height%3D%2264%22%20rx%3D%2214%22%20fill%3D%22%230b7285%22%2F%3E%3Ctext%20x%3D%2232%22%20y%3D%2232%22%20dy%3D%220.35em%22%20text-anchor%3D%22middle%22%20font-size%3D%2242%22%20font-family%3D%22Helvetica%2C%20Arial%2C%20sans-serif%22%20font-weight%3D%22700%22%20fill%3D%22%23ffffff%22%3EB%3C%2Ftext%3E%3C%2Fsvg%3E">',
    },
  },
  {
    values: {
      letters: 'ab',
      shape: 'circle',
      background: '222',
      color: 'fd0',
      font: 'serif',
      bold: false,
    },
    output: {
      svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"><circle cx="32" cy="32" r="32" fill="#222222"/><text x="32" y="32" dy="0.35em" text-anchor="middle" font-size="30" font-family="Georgia, \'Times New Roman\', serif" fill="#ffdd00">ab</text></svg>',
      link: '<link rel="icon" href="data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2064%2064%22%20width%3D%2264%22%20height%3D%2264%22%3E%3Ccircle%20cx%3D%2232%22%20cy%3D%2232%22%20r%3D%2232%22%20fill%3D%22%23222222%22%2F%3E%3Ctext%20x%3D%2232%22%20y%3D%2232%22%20dy%3D%220.35em%22%20text-anchor%3D%22middle%22%20font-size%3D%2230%22%20font-family%3D%22Georgia%2C%20\'Times%20New%20Roman\'%2C%20serif%22%20fill%3D%22%23ffdd00%22%3Eab%3C%2Ftext%3E%3C%2Fsvg%3E">',
    },
  },
  {
    values: { letters: 'tmp', shape: 'square', font: 'mono' },
    output: {
      svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"><rect width="64" height="64" fill="#1c7ed6"/><text x="32" y="32" dy="0.35em" text-anchor="middle" font-size="21" font-family="Menlo, Consolas, \'Courier New\', monospace" font-weight="700" fill="#ffffff">tmp</text></svg>',
      link: '<link rel="icon" href="data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2064%2064%22%20width%3D%2264%22%20height%3D%2264%22%3E%3Crect%20width%3D%2264%22%20height%3D%2264%22%20fill%3D%22%231c7ed6%22%2F%3E%3Ctext%20x%3D%2232%22%20y%3D%2232%22%20dy%3D%220.35em%22%20text-anchor%3D%22middle%22%20font-size%3D%2221%22%20font-family%3D%22Menlo%2C%20Consolas%2C%20\'Courier%20New\'%2C%20monospace%22%20font-weight%3D%22700%22%20fill%3D%22%23ffffff%22%3Etmp%3C%2Ftext%3E%3C%2Fsvg%3E">',
    },
  },
]

export const invalid = [
  { values: { letters: 'ABCD' } },
  { values: { background: 'blue' } },
  { values: { color: '#12' } },
]
