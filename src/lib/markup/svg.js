// Small helpers for tools that draw an SVG image as text.
import { ToolError } from '#toolkit/tool-error.js'

/** An SVG document as a data URI, for an <img> or a download. */
export function svgDataUri(svg) {
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

/** A number for SVG output: at most three decimals, no trailing zeros. */
export const svgNumber = (value) => String(Math.round(value * 1000) / 1000)

/**
 * Reads a color written as #rgb or #rrggbb, with or without the #, and gives
 * it back as #rrggbb. `name` starts the error message, such as "The background".
 */
export function hexColor(text, name) {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(text.trim())
  if (!match) throw new ToolError(`${name} must be a hex color such as #1c7ed6.`)
  const hex = match[1].toLowerCase()
  return `#${hex.length === 3 ? hex.replace(/./g, '$&$&') : hex}`
}
