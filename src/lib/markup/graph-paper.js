// Graph paper as SVG. All measures are millimetres.
import { svgNumber as n } from './svg.js'

/** Paper sizes as [width, height] in portrait. */
export const PAPER_SIZES = {
  a5: [148, 210],
  a4: [210, 297],
  a3: [297, 420],
  letter: [215.9, 279.4],
  legal: [215.9, 355.6],
}

// How many whole steps fit; a tiny allowance keeps 190 / 5 from becoming 37.999.
const steps = (length, step) => Math.floor(length / step + 1e-9)

/**
 * A sheet of `width` by `height` filled with a pattern: 'squares', 'lines'
 * (ruled), 'dots' or 'isometric' (triangles with sides of `spacing`). The
 * pattern is centred, so that what is left over is the same on both sides.
 * With `heavyEvery`, every so many lines of a square grid is drawn heavier.
 */
export function graphPaperSvg({ width, height, pattern, spacing, heavyEvery = 0, color }) {
  // Isometric columns are closer together than its rows: the height of a triangle.
  const stepX = pattern === 'isometric' ? (spacing * Math.sqrt(3)) / 2 : spacing
  const columns = steps(width, stepX)
  const rows = steps(height, spacing)
  const x0 = (width - columns * stepX) / 2
  const y0 = (height - rows * spacing) / 2
  const x1 = x0 + columns * stepX
  const y1 = y0 + rows * spacing
  const x = (column) => x0 + column * stepX
  const y = (row) => y0 + row * spacing

  let light = ''
  let heavy = ''
  let dots = ''
  const vertical = (column) => `M${n(x(column))} ${n(y0)}V${n(y1)}`
  const horizontal = (row) => `M${n(x0)} ${n(y(row))}H${n(x1)}`
  // A line that starts at the left edge at height `from` and climbs or falls
  // by `slope` for each unit to the right, cut off at the top and bottom.
  const diagonal = (from, slope) => {
    const reach = (level) => x0 + (level - from) / slope
    const start = Math.max(x0, reach(slope > 0 ? y0 : y1))
    const end = Math.min(x1, reach(slope > 0 ? y1 : y0))
    if (end - start < 1e-6) return ''
    const level = (at) => from + slope * (at - x0)
    return `M${n(start)} ${n(level(start))}L${n(end)} ${n(level(end))}`
  }

  if (pattern === 'squares') {
    const isHeavy = (index) => heavyEvery > 0 && index % heavyEvery === 0
    for (let column = 0; column <= columns; column++) {
      if (isHeavy(column)) heavy += vertical(column)
      else light += vertical(column)
    }
    for (let row = 0; row <= rows; row++) {
      if (isHeavy(row)) heavy += horizontal(row)
      else light += horizontal(row)
    }
  } else if (pattern === 'lines') {
    for (let row = 0; row <= rows; row++) light += horizontal(row)
  } else if (pattern === 'dots') {
    // Drawn as dashed lines: a dash of no length with round ends is a dot. The
    // line runs a hair past the last column, so that its dot is not lost.
    for (let row = 0; row <= rows; row++) dots += `M${n(x0)} ${n(y(row))}H${n(x1 + 0.01)}`
  } else {
    for (let column = 0; column <= columns; column++) light += vertical(column)
    // The slanted lines rise or fall half a row for each column.
    const slope = spacing / 2 / stepX
    const extra = Math.ceil(columns / 2)
    for (let row = -extra; row <= rows + extra; row++) {
      light += diagonal(y(row), slope) + diagonal(y(row), -slope)
    }
  }

  const path = (d, width, more = '') =>
    d && `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"${more}/>`
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n(width)} ${n(height)}" width="${n(width)}mm" height="${n(height)}mm">` +
    path(light, 0.15) +
    path(heavy, 0.35) +
    path(dots, 0.5, ` stroke-linecap="round" stroke-dasharray="0 ${n(spacing)}"`) +
    '</svg>'
  )
}
