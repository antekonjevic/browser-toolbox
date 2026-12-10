// How well two colors can be told apart, the way WCAG 2 measures it.
import { oklchToSrgb, readHex, rgbToOklch, toLinear, writeHex } from './color.js'

/** Relative luminance: 0 for black, 1 for white. */
export const luminance = ({ r, g, b }) =>
  0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b)

/** The contrast ratio of two solid colors: 1 for the same color, 21 for black on white. */
export function contrastRatio(one, other) {
  const [dark, light] = [luminance(one), luminance(other)].sort((a, b) => a - b)
  return (light + 0.05) / (dark + 0.05)
}

/**
 * A ratio with two decimals, cut and not rounded: 4.499 is "4.49", because it
 * does not reach 4.5.
 */
export const ratioText = (ratio) => `${(Math.floor(ratio * 100 + 1e-9) / 100).toFixed(2)}:1`

// The least ratio for each claim of WCAG 2: text (1.4.3 and 1.4.6) and the
// parts of controls and graphics (1.4.11).
export const NEEDS = { aaLarge: 3, aa: 4.5, aaaLarge: 4.5, aaa: 7, parts: 3 }

/** The strongest claim a ratio supports for text: "AAA", "AA", "AA large" or "Fail". */
export function textLevel(ratio) {
  if (ratio >= NEEDS.aaa) return 'AAA'
  if (ratio >= NEEDS.aa) return 'AA'
  return ratio >= NEEDS.aaLarge ? 'AA large' : 'Fail'
}

/**
 * The color nearest to `color` that has at least the ratio `target` with a
 * solid `backdrop`: the same hue, lighter or darker. Gives it as #rrggbb, or
 * null when no lightness of this color gets there. It moves away from the
 * backdrop first, the way the color already leans.
 */
export function reach(color, backdrop, target) {
  const start = rgbToOklch(color)
  const enough = (hex) => contrastRatio(readHex(hex), backdrop) >= target
  const at = (l) => writeHex(oklchToSrgb({ ...start, l }))
  const darker = luminance(color) <= luminance(backdrop)
  for (const end of darker ? [0, 1] : [1, 0]) {
    if (!enough(at(end))) continue
    // Between a lightness that is not enough and one that is.
    let [short, far] = [start.l, end]
    for (let step = 0; step < 24; step++) {
      const middle = (short + far) / 2
      if (enough(at(middle))) far = middle
      else short = middle
    }
    return at(far)
  }
  return null
}
