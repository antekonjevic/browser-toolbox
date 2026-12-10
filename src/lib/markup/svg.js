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

/**
 * The curves of a smooth line through points, as SVG path commands that follow
 * a move to the first point. A closed line comes back to where it started.
 * Each point is [x, y].
 */
export function smoothCurves(points, closed = false) {
  const count = points.length
  // The neighbor of a point; an open line has none beyond its ends.
  const at = (index) =>
    closed ? points[(index + count) % count] : points[Math.min(Math.max(index, 0), count - 1)]
  const curves = []
  for (let index = 0; index < (closed ? count : count - 1); index++) {
    const [before, from, to, after] = [at(index - 1), at(index), at(index + 1), at(index + 2)]
    // A sixth of the way its neighbors point: the curve passes through smoothly.
    const numbers = [
      from[0] + (to[0] - before[0]) / 6,
      from[1] + (to[1] - before[1]) / 6,
      to[0] - (after[0] - from[0]) / 6,
      to[1] - (after[1] - from[1]) / 6,
      to[0],
      to[1],
    ]
    curves.push(`C${numbers.map(svgNumber).join(' ')}`)
  }
  return curves.join(' ')
}
