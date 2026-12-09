// A favicon drawn as SVG: a letter or an emoji, on a background or without one.
import { escapeXml } from './escape.js'
import { svgDataUri } from './svg.js'

export const FAVICON_SHAPES = [
  { value: 'square', label: 'Square' },
  { value: 'rounded', label: 'Rounded' },
  { value: 'circle', label: 'Circle' },
]

const SIZE = 64

function backdrop(shape, fill) {
  if (shape === 'circle') return `<circle cx="32" cy="32" r="32" fill="${fill}"/>`
  const corners = shape === 'rounded' ? ' rx="14"' : ''
  return `<rect width="${SIZE}" height="${SIZE}"${corners} fill="${fill}"/>`
}

/**
 * The icon as an SVG document of 64 by 64 units. `background` is a color or
 * empty for none; `style` is extra attributes for the text, such as its font.
 */
export function faviconSvg({ text, fontSize, style = '', background = '', shape = 'square' }) {
  const attributes = style && ` ${style}`
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}" width="${SIZE}" height="${SIZE}">` +
    (background && backdrop(shape, background)) +
    // 0.35em below the middle puts the middle of the letters on the middle of the icon.
    `<text x="32" y="32" dy="0.35em" text-anchor="middle" font-size="${fontSize}"${attributes}>${escapeXml(text)}</text></svg>`
  )
}

/** The tag that makes the icon a page's favicon with no file to host. */
export function faviconLink(svg) {
  return `<link rel="icon" href="${svgDataUri(svg)}">`
}

/** The characters of a text as a reader counts them: an emoji with a skin tone is one. */
export function characters(text) {
  return Array.from(new Intl.Segmenter().segment(text), (part) => part.segment)
}
