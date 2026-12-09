import { characters, FAVICON_SHAPES, faviconLink, faviconSvg } from '#lib/markup/favicon.js'
import { hexColor } from '#lib/markup/svg.js'
import { ToolError } from '#toolkit/tool-error.js'

export const fields = [
  { id: 'emoji', type: 'text', label: 'Emoji', default: '🚀', required: true },
  { id: 'withBackground', type: 'switch', label: 'Background behind the emoji', default: false },
  {
    id: 'background',
    type: 'color',
    label: 'Background',
    default: '#ffe066',
    show: (values) => values.withBackground,
  },
  {
    id: 'shape',
    type: 'segmented',
    label: 'Shape',
    data: FAVICON_SHAPES,
    default: 'rounded',
    show: (values) => values.withBackground,
  },
]

/** The icon as SVG, and the tag that puts it on a page. */
export function build({ emoji, withBackground, background, shape }) {
  const text = emoji.trim()
  if (characters(text).length > 1) throw new ToolError('Enter one emoji.')
  // On a background the emoji is smaller, to leave an edge around it.
  const svg = withBackground
    ? faviconSvg({ text, fontSize: 40, background: hexColor(background, 'The background'), shape })
    : faviconSvg({ text, fontSize: 52 })
  return { svg, link: faviconLink(svg) }
}

export const examples = [
  {
    values: { emoji: '🦊' },
    output: {
      svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"><text x="32" y="32" dy="0.35em" text-anchor="middle" font-size="52">🦊</text></svg>',
      link: '<link rel="icon" href="data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2064%2064%22%20width%3D%2264%22%20height%3D%2264%22%3E%3Ctext%20x%3D%2232%22%20y%3D%2232%22%20dy%3D%220.35em%22%20text-anchor%3D%22middle%22%20font-size%3D%2252%22%3E%F0%9F%A6%8A%3C%2Ftext%3E%3C%2Fsvg%3E">',
    },
  },
  {
    values: { emoji: '📚', withBackground: true, background: '#e7f5ff', shape: 'circle' },
    output: {
      svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"><circle cx="32" cy="32" r="32" fill="#e7f5ff"/><text x="32" y="32" dy="0.35em" text-anchor="middle" font-size="40">📚</text></svg>',
      link: '<link rel="icon" href="data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2064%2064%22%20width%3D%2264%22%20height%3D%2264%22%3E%3Ccircle%20cx%3D%2232%22%20cy%3D%2232%22%20r%3D%2232%22%20fill%3D%22%23e7f5ff%22%2F%3E%3Ctext%20x%3D%2232%22%20y%3D%2232%22%20dy%3D%220.35em%22%20text-anchor%3D%22middle%22%20font-size%3D%2240%22%3E%F0%9F%93%9A%3C%2Ftext%3E%3C%2Fsvg%3E">',
    },
  },
]

export const invalid = [
  { values: { emoji: '🚀🚀' } },
  { values: { withBackground: true, background: 'yellow' } },
]
