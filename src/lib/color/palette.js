// Colors that go with a color: harmonies, shades, tints and a Tailwind scale.
import { hslToRgb, mix, oklchToSrgb, rgbToHsl, rgbToOklch } from './color.js'

const BLACK = { r: 0, g: 0, b: 0 }
const WHITE = { r: 1, g: 1, b: 1 }

// Where on the color wheel the colors of each scheme lie, in degrees from the base.
const TURNS = {
  complementary: [0, 180],
  analogous: [-30, 0, 30],
  split: [0, 150, 210],
  triadic: [0, 120, 240],
  tetradic: [0, 60, 180, 240],
  square: [0, 90, 180, 270],
}

export const SCHEMES = [
  { value: 'complementary', label: 'Complementary (2 colors)' },
  { value: 'analogous', label: 'Analogous (3 colors)' },
  { value: 'split', label: 'Split complementary (3 colors)' },
  { value: 'triadic', label: 'Triadic (3 colors)' },
  { value: 'tetradic', label: 'Tetradic (4 colors)' },
  { value: 'square', label: 'Square (4 colors)' },
  { value: 'monochromatic', label: 'Monochromatic (5 colors)' },
]

/** One hue from dark to light: five colors with the base among them. */
function monochromatic(color) {
  const { h, s, l } = rgbToHsl(color)
  // Five steps of lightness, 15 apart, as near to the base as 10 to 90 allow.
  const first = Math.min(Math.max(l - 30, 10), 30)
  const steps = [0, 1, 2, 3, 4].map((step) => first + step * 15)
  const nearest = steps.reduce((best, step) =>
    Math.abs(step - l) < Math.abs(best - l) ? step : best,
  )
  return steps.map((step) =>
    step === nearest ? color : { ...hslToRgb({ h, s, l: step }), alpha: 1 },
  )
}

/** The colors of a scheme, the base among them. Hues turn on the HSL color wheel. */
export function harmony(color, scheme) {
  const base = { r: color.r, g: color.g, b: color.b, alpha: 1 }
  if (scheme === 'monochromatic') return monochromatic(base)
  const { h, s, l } = rgbToHsl(base)
  return TURNS[scheme].map((turn) =>
    turn === 0 ? base : { ...hslToRgb({ h: (h + turn + 360) % 360, s, l }), alpha: 1 },
  )
}

/** `steps` colors from the color itself toward `end`, evenly spaced, the end left out. */
const toward = (color, end, steps) =>
  Array.from({ length: steps }, (_, step) => ({
    ...mix({ ...color, alpha: 1 }, end, step / steps),
    share: step / steps,
  }))

/** The color mixed with more and more black. Each has `share`, the part of black in it. */
export const shades = (color, steps) => toward(color, BLACK, steps)
/** The color mixed with more and more white. */
export const tints = (color, steps) => toward(color, WHITE, steps)

export const TAILWIND_STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]
// How light each step of a scale is (OKLCH lightness), and how strong its
// color is next to the strongest step.
const LIGHTNESS = [0.975, 0.94, 0.885, 0.81, 0.71, 0.62, 0.54, 0.465, 0.395, 0.33, 0.245]
const STRENGTH = [0.08, 0.17, 0.32, 0.55, 0.82, 1, 1, 0.92, 0.78, 0.62, 0.42]

/**
 * A scale of eleven colors from 50 to 950 around a color. The color itself
 * takes the step nearest to it in lightness; the others keep its hue, and get
 * lighter and darker from there to the ends of the scale.
 */
export function tailwindScale(color) {
  const base = rgbToOklch(color)
  const own = LIGHTNESS.reduce(
    (best, light, index) =>
      Math.abs(light - base.l) < Math.abs(LIGHTNESS[best] - base.l) ? index : best,
    0,
  )
  const [top, bottom] = [LIGHTNESS[0], LIGHTNESS[10]]
  return TAILWIND_STEPS.map((step, index) => {
    if (index === own) return { step, r: color.r, g: color.g, b: color.b, alpha: 1, base: true }
    // The way from the base to an end of the scale, in the steps the scale takes there.
    const l =
      index < own
        ? base.l + ((LIGHTNESS[index] - LIGHTNESS[own]) / (top - LIGHTNESS[own])) * (top - base.l)
        : base.l -
          ((LIGHTNESS[own] - LIGHTNESS[index]) / (LIGHTNESS[own] - bottom)) * (base.l - bottom)
    const c = (base.c * STRENGTH[index]) / STRENGTH[own]
    const { r, g, b } = oklchToSrgb({ l, c, h: base.h })
    return { step, r, g, b, alpha: 1, base: false }
  })
}
