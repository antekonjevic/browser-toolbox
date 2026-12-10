// Colors: reading and writing HEX, RGB, HSL and OKLCH, and the math between
// them. A color is { r, g, b, alpha } in sRGB with every part from 0 to 1.
import { ToolError } from '#toolkit/tool-error.js'

const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value))
/** A number with at most `places` decimals and no trailing zeros; never "-0". */
const fixed = (value, places) => String(Number(value.toFixed(places)) || 0)

// --- The math ---------------------------------------------------------------

/** Hue (0 to 360), saturation and lightness (0 to 100) of an sRGB color. */
export function rgbToHsl({ r, g, b }) {
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  const range = max - min
  if (range === 0) return { h: 0, s: 0, l: l * 100 }
  const s = range / (1 - Math.abs(2 * l - 1))
  let h
  if (max === r) h = ((g - b) / range) % 6
  else if (max === g) h = (b - r) / range + 2
  else h = (r - g) / range + 4
  return { h: (h * 60 + 360) % 360, s: s * 100, l: l * 100 }
}

export function hslToRgb({ h, s, l }) {
  const chroma = (1 - Math.abs((2 * l) / 100 - 1)) * (s / 100)
  const part = (n) => {
    const k = (n + h / 30) % 12
    return l / 100 - (chroma / 2) * Math.max(-1, Math.min(k - 3, 9 - k, 1))
  }
  return { r: part(0), g: part(8), b: part(4) }
}

// sRGB's curve between the stored value and the light it stands for.
export const toLinear = (c) =>
  Math.abs(c) <= 0.04045 ? c / 12.92 : Math.sign(c) * ((Math.abs(c) + 0.055) / 1.055) ** 2.4
export const toStored = (c) =>
  Math.abs(c) <= 0.0031308 ? c * 12.92 : Math.sign(c) * (1.055 * Math.abs(c) ** (1 / 2.4) - 0.055)

// The matrices of CSS Color 4: linear sRGB to XYZ (D65), XYZ to the cone
// responses of Oklab, those (after a cube root) to Oklab, and each way back.
const RGB_TO_XYZ = [
  [506752 / 1228815, 87881 / 245763, 12673 / 70218],
  [87098 / 409605, 175762 / 245763, 12673 / 175545],
  [7918 / 409605, 87881 / 737289, 1001167 / 1053270],
]
const XYZ_TO_RGB = [
  [12831 / 3959, -329 / 214, -1974 / 3959],
  [-851781 / 878810, 1648619 / 878810, 36519 / 878810],
  [705 / 12673, -2585 / 12673, 705 / 667],
]
const XYZ_TO_LMS = [
  [0.819022437996703, 0.3619062600528904, -0.1288737815209879],
  [0.0329836539323885, 0.9292868615863434, 0.0361446663506424],
  [0.0481771893596242, 0.2642395317527308, 0.6335478284694309],
]
const LMS_TO_XYZ = [
  [1.2268798758459243, -0.5578149944602171, 0.2813910456659647],
  [-0.0405757452148008, 1.112286803280317, -0.0717110580655164],
  [-0.0763729366746601, -0.4214933324022432, 1.5869240198367816],
]
const LMS_TO_LAB = [
  [0.210454268309314, 0.7936177747023054, -0.0040720430116193],
  [1.9779985324311684, -2.42859224204858, 0.450593709617411],
  [0.0259040424655478, 0.7827717124575296, -0.8086757549230774],
]
const LAB_TO_LMS = [
  [1, 0.3963377773761749, 0.2158037573099136],
  [1, -0.1055613458156586, -0.0638541728258133],
  [1, -0.0894841775298119, -1.2914855480194092],
]
const times = (matrix, vector) =>
  matrix.map((row) => row[0] * vector[0] + row[1] * vector[1] + row[2] * vector[2])

/** OKLCH of an sRGB color: lightness 0 to 1, chroma, and hue 0 to 360. */
export function rgbToOklch({ r, g, b }) {
  const cones = times(XYZ_TO_LMS, times(RGB_TO_XYZ, [r, g, b].map(toLinear)))
  const [l, a, yellow] = times(LMS_TO_LAB, cones.map(Math.cbrt))
  return {
    l,
    c: Math.hypot(a, yellow),
    h: ((Math.atan2(yellow, a) * 180) / Math.PI + 360) % 360,
  }
}

/** The sRGB color of an OKLCH one. Its parts lie outside 0 to 1 when sRGB cannot show it. */
export function oklchToRgb({ l, c, h }) {
  const lab = [l, c * Math.cos((h * Math.PI) / 180), c * Math.sin((h * Math.PI) / 180)]
  const cones = times(LAB_TO_LMS, lab).map((cone) => cone ** 3)
  const [r, g, b] = times(XYZ_TO_RGB, times(LMS_TO_XYZ, cones)).map(toStored)
  return { r, g, b }
}

// Half a step of the 256 a screen has: closer than that, a color is in sRGB.
const SLACK = 0.5 / 255
const fits = ({ r, g, b }) => [r, g, b].every((part) => part >= -SLACK && part <= 1 + SLACK)

/**
 * An OKLCH color as sRGB. A color sRGB cannot show keeps its lightness and
 * hue and loses chroma until it fits; `outside` says that this happened.
 */
export function oklchToSrgb(oklch) {
  let color = oklchToRgb(oklch)
  const outside = !fits(color)
  if (outside) {
    let [low, high] = [0, oklch.c]
    for (let step = 0; step < 24; step++) {
      const middle = (low + high) / 2
      if (fits(oklchToRgb({ ...oklch, c: middle }))) low = middle
      else high = middle
    }
    color = oklchToRgb({ ...oklch, c: low })
  }
  return { r: clamp(color.r), g: clamp(color.g), b: clamp(color.b), outside }
}

// --- Reading ----------------------------------------------------------------

const NUMBER = /^([+-]?(?:\d+\.?\d*|\.\d+))(%|deg|grad|rad|turn)?$/i
const TURN = { deg: 360, grad: 400, rad: 2 * Math.PI, turn: 1 }

/** The numbers between the brackets of rgb(…), hsl(…) or oklch(…), or written bare. */
function parts(text, names, problem) {
  const call = /^([a-z]+)\s*\(\s*(.*?)\s*\)$/i.exec(text)
  if (call && !names.includes(call[1].toLowerCase())) throw problem
  const list = (call ? call[2] : text)
    .replace(/[,/]/g, ' ')
    .trim()
    .split(/\s+/)
    .map((part) => (part.toLowerCase() === 'none' ? ['0', '0', undefined] : NUMBER.exec(part)))
  if (list.length < 3 || list.length > 4 || list.includes(null)) throw problem
  return list.map(([, number, unit]) => ({ value: Number(number), unit: unit?.toLowerCase() }))
}

function alphaOf(part, problem) {
  if (!part) return 1
  const alpha = part.unit === '%' ? part.value / 100 : part.value
  if ((part.unit && part.unit !== '%') || alpha < 0 || alpha > 1) throw problem
  return alpha
}

function hueOf({ value, unit = 'deg' }, problem) {
  if (unit === '%') throw problem
  return ((((value / TURN[unit]) * 360) % 360) + 360) % 360
}

/** A number or percentage from 0 to `top` (100% is `top`), as a share of `top`. */
function shareOf({ value, unit }, top, problem) {
  const share = unit === '%' ? value / 100 : value / top
  if ((unit && unit !== '%') || share < 0 || share > 1) throw problem
  return share
}

export function readHex(text) {
  const match = /^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(text.trim())
  if (!match) {
    throw new ToolError(
      `“${text.trim()}” is not a HEX color. Write it as #ff8800, #f80, or with opacity as #ff880080.`,
    )
  }
  const hex = match[1].length < 6 ? match[1].replace(/./g, '$&$&') : match[1]
  const [r, g, b, alpha = 1] = hex.match(/../g).map((pair) => parseInt(pair, 16) / 255)
  return { r, g, b, alpha }
}

export function readRgb(text) {
  const problem = new ToolError(
    `“${text.trim()}” is not an RGB color. Write it as rgb(255, 136, 0) or 255 136 0, each part from 0 to 255; a fourth part from 0 to 1 is the opacity.`,
  )
  const [r, g, b, alpha] = parts(text.trim(), ['rgb', 'rgba'], problem)
  return {
    r: shareOf(r, 255, problem),
    g: shareOf(g, 255, problem),
    b: shareOf(b, 255, problem),
    alpha: alphaOf(alpha, problem),
  }
}

export function readHsl(text) {
  const problem = new ToolError(
    `“${text.trim()}” is not an HSL color. Write it as hsl(32, 100%, 50%) or 32 100 50: the hue in degrees, then saturation and lightness from 0 to 100.`,
  )
  const [h, s, l, alpha] = parts(text.trim(), ['hsl', 'hsla'], problem)
  const color = hslToRgb({
    h: hueOf(h, problem),
    s: shareOf(s, 100, problem) * 100,
    l: shareOf(l, 100, problem) * 100,
  })
  return { ...color, alpha: alphaOf(alpha, problem) }
}

export function readOklch(text) {
  const problem = new ToolError(
    `“${text.trim()}” is not an OKLCH color. Write it as oklch(75% 0.17 62): lightness from 0% to 100%, chroma from 0 (about 0.4 at most), and the hue in degrees.`,
  )
  const [l, c, h, alpha] = parts(text.trim(), ['oklch'], problem)
  // Lightness is a share of 1 in CSS; a number above 1 can only be meant as a percentage.
  const lightness = shareOf(l, l.unit || l.value > 1 ? 100 : 1, problem)
  if ((c.unit && c.unit !== '%') || c.value < 0) throw problem
  const chroma = c.unit === '%' ? (c.value / 100) * 0.4 : c.value
  const color = oklchToSrgb({ l: lightness, c: chroma, h: hueOf(h, problem) })
  return { ...color, alpha: alphaOf(alpha, problem) }
}

const READERS = [
  [/^(?:#|[0-9a-f]+$)/i, readHex],
  [/^rgba?\s*\(/i, readRgb],
  [/^hsla?\s*\(/i, readHsl],
  [/^oklch\s*\(/i, readOklch],
]

/**
 * Reads a color written in any of the four ways; RGB, HSL and OKLCH with their
 * name and brackets. `name` starts the message when the text is none of them.
 */
export function readColor(text, name = 'The color') {
  const reader = READERS.find(([shape]) => shape.test(text.trim()))
  if (!reader) {
    throw new ToolError(
      `${name} must be a color such as #1c7ed6, rgb(28, 126, 214), hsl(208, 77%, 47%) or oklch(58% 0.16 251).`,
    )
  }
  return reader[1](text)
}

const NAMED = /^(#?[0-9a-f]+(?![0-9a-z])|[a-z]+\s*\([^)]*\))[\s,;:]*(.*)$/i

/**
 * Reads a list of colors, one on each line, each with the name it may have
 * after it: "#1c7ed6 Brand blue". Gives [{ color, name }]; a color without a
 * name is named by its HEX code. Empty lines are skipped; `most` is how many
 * colors the tool takes.
 */
export function readColorList(text, most) {
  const lines = text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '')
  if (lines.length === 0) throw new ToolError('Enter at least one color, such as #1c7ed6.')
  if (lines.length > most) {
    throw new ToolError(`That is ${lines.length} colors; this tool takes up to ${most}.`)
  }
  return lines.map((line, index) => {
    const [, written = line, name = ''] = NAMED.exec(line) ?? []
    const color = readColor(written, `Line ${index + 1}`)
    return { color, name: name.trim() || writeHex(color) }
  })
}

// --- Writing ----------------------------------------------------------------

const byte = (part) => Math.round(clamp(part) * 255)

/** An opacity the way browsers write it: two decimals when that is the same step of 255, else three. */
function alphaText(alpha) {
  const short = Number(alpha.toFixed(2))
  return String(byte(short) === byte(alpha) ? short : Number(alpha.toFixed(3)))
}

/** #ff8800, with the opacity as a fourth pair when the color is not solid. */
export function writeHex({ r, g, b, alpha = 1 }, upper = false) {
  const bytes = [r, g, b, ...(byte(alpha) < 255 ? [alpha] : [])].map(byte)
  const hex = `#${bytes.map((value) => value.toString(16).padStart(2, '0')).join('')}`
  return upper ? hex.toUpperCase() : hex
}

/** A CSS function in the old way, "hsla(32, 100%, 50%, 0.5)", or the new, "hsl(32 100% 50% / 0.5)". */
function call(name, values, alpha, modern) {
  const solid = byte(alpha) === 255
  if (modern) return `${name}(${values.join(' ')}${solid ? '' : ` / ${alphaText(alpha)}`})`
  return solid
    ? `${name}(${values.join(', ')})`
    : `${name}a(${values.join(', ')}, ${alphaText(alpha)})`
}

export const writeRgb = ({ r, g, b, alpha = 1 }, modern = false) =>
  call('rgb', [r, g, b].map(byte), alpha, modern)

export function writeHsl({ alpha = 1, ...color }, modern = false) {
  const { h, s, l } = rgbToHsl(color)
  // A hue of 359.96 is written as 0, not as 360.
  return call('hsl', [fixed(h, 1) % 360, `${fixed(s, 1)}%`, `${fixed(l, 1)}%`], alpha, modern)
}

/** oklch(75% 0.17 62), or with the lightness as a number: oklch(0.75 0.17 62). */
export function writeOklch({ alpha = 1, ...color }, number = false) {
  const { l, c, h } = rgbToOklch(color)
  // A gray has no hue: what the math gives for it is noise.
  const gray = c < 0.00005
  const values = [
    number ? fixed(l, 4) : `${fixed(l * 100, 2)}%`,
    // Five decimals of chroma: with four, some colors come back one step off.
    gray ? '0' : fixed(c, 5),
    gray ? '0' : fixed(h, 2) % 360,
  ]
  return `oklch(${values.join(' ')}${byte(alpha) === 255 ? '' : ` / ${alphaText(alpha)}`})`
}

const WRITERS = { hex: writeHex, rgb: writeRgb, hsl: writeHsl, oklch: writeOklch }

/** A color in the notation asked for: "hex", "rgb", "hsl" or "oklch". */
export const writeColor = (color, format) => WRITERS[format](color)

/** The choice of a notation, for the tools that write colors. */
export const FORMAT_FIELD = {
  id: 'format',
  type: 'select',
  label: 'Write colors as',
  data: [
    { value: 'hex', label: 'HEX' },
    { value: 'rgb', label: 'RGB' },
    { value: 'hsl', label: 'HSL' },
    { value: 'oklch', label: 'OKLCH' },
  ],
  default: 'hex',
}

/** The color a share of the way from one color to another, part by part as stored. */
export function mix(from, to, share) {
  const part = (a, b) => a + (b - a) * share
  return {
    r: part(from.r, to.r),
    g: part(from.g, to.g),
    b: part(from.b, to.b),
    alpha: part(from.alpha ?? 1, to.alpha ?? 1),
  }
}

/** A see-through color as it looks on a solid one. */
export const over = (color, backdrop) => ({ ...mix(backdrop, color, color.alpha ?? 1), alpha: 1 })
