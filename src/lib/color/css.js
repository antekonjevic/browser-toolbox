// Writing CSS for the tools that build it.
import { hexColor } from '#lib/markup/svg.js'
import { readHex, writeRgb } from './color.js'

/** A number for CSS: at most `places` decimals, no trailing zeros, never "-0". */
export const cssNumber = (value, places = 2) => String(Number(value.toFixed(places)) || 0)

/** A length in pixels: "8px", and "0" without a unit. */
export const px = (value) => (Number(cssNumber(value)) === 0 ? '0' : `${cssNumber(value)}px`)

/** A rule: its selector and its [property, value] pairs, a declaration on each line. */
export const cssRule = (selector, declarations) =>
  `${selector} {\n${declarations.map(([property, value]) => `  ${property}: ${value};`).join('\n')}\n}`

/**
 * A color field's #rrggbb at an opacity in percent: the code itself when
 * solid, else rgb(28 126 214 / 0.5). `name` starts the error message.
 */
export function fadedColor(text, name, opacity = 100) {
  const hex = hexColor(text, name)
  return opacity >= 100 ? hex : writeRgb({ ...readHex(hex), alpha: opacity / 100 }, true)
}

/** A list of [name, value] pairs to copy: the values alone, or as CSS variables. */
export const valuesText = (pairs, variables) =>
  variables
    ? cssRule(
        ':root',
        pairs.map(([name, value]) => [`--${name}`, value]),
      )
    : pairs.map(([, value]) => value).join('\n')
